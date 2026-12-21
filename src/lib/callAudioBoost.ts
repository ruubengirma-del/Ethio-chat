/**
 * Call Speaker Boost (2x Loud Audio) utility for Chat & Team voice/video calls.
 * Routes remote WebRTC audio streams through a Web Audio GainNode + DynamicsCompressorNode
 * when Speaker Boost is enabled so call sound doubles smoothly without harsh clipping.
 */

const CALL_SPEAKER_BOOST_STORAGE_KEY = 'ethio_call_speaker_boost';
export const SPEAKER_BOOST_GAIN = 3.2;
const SPEAKER_BOOST_PRESENCE_DB = 3.5;

let sharedBoostAudioCtx: AudioContext | null = null;

export function getStoredCallSpeakerBoost(profilePref?: boolean): boolean {
  if (typeof profilePref === 'boolean') return profilePref;
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(CALL_SPEAKER_BOOST_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setStoredCallSpeakerBoost(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CALL_SPEAKER_BOOST_STORAGE_KEY, enabled ? 'true' : 'false');
  } catch {
    // ignore storage errors
  }
}

function getOrCreateBoostContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedBoostAudioCtx || sharedBoostAudioCtx.state === 'closed') {
    sharedBoostAudioCtx = new Ctx();
  }
  if (sharedBoostAudioCtx.state === 'suspended') {
    sharedBoostAudioCtx.resume().catch(() => {});
  }
  return sharedBoostAudioCtx;
}

export interface StreamSpeakerBoostHandle {
  update: (stream: MediaStream | null, audioEl: HTMLAudioElement | null, enabled: boolean) => void;
  unlock: () => void;
  dispose: () => void;
}

export function createStreamSpeakerBoostHandle(): StreamSpeakerBoostHandle {
  let sourceNode: MediaStreamAudioSourceNode | null = null;
  let presenceFilterNode: BiquadFilterNode | null = null;
  let gainNode: GainNode | null = null;
  let compressorNode: DynamicsCompressorNode | null = null;
  let analyserNode: AnalyserNode | null = null;
  let probeTimer: ReturnType<typeof setInterval> | null = null;
  let boostVerifiedLive = false;
  let boundCtx: AudioContext | null = null;
  let boundStateChange: (() => void) | null = null;
  let currentAudioEl: HTMLAudioElement | null = null;
  let activeStreamId = '';
  let activeTrackIdsKey = '';
  let activeBoosted = false;

  const isIOSLike =
    typeof navigator !== 'undefined' &&
    (/iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

  const syncElementMute = () => {
    const el = currentAudioEl;
    if (!el) return;
    // Never mute the native <audio> element on iOS/WebKit (it breaks WebRTC decoding)
    // or before our AnalyserNode confirms Web Audio is actually emitting non-zero samples.
    if (!isIOSLike && activeBoosted && boostVerifiedLive && boundCtx && boundCtx.state === 'running') {
      el.muted = true;
    } else {
      el.muted = false;
      el.volume = 1;
    }
  };

  const stopProbe = () => {
    if (probeTimer) {
      clearInterval(probeTimer);
      probeTimer = null;
    }
    boostVerifiedLive = false;
  };

  const detachStateListener = () => {
    if (boundCtx && boundStateChange) {
      try {
        boundCtx.removeEventListener('statechange', boundStateChange);
      } catch {}
    }
    boundStateChange = null;
    boundCtx = null;
  };

  const disconnectPipeline = () => {
    stopProbe();
    detachStateListener();
    try {
      sourceNode?.disconnect();
    } catch {}
    try {
      presenceFilterNode?.disconnect();
    } catch {}
    try {
      gainNode?.disconnect();
    } catch {}
    try {
      compressorNode?.disconnect();
    } catch {}
    try {
      analyserNode?.disconnect();
    } catch {}
    sourceNode = null;
    presenceFilterNode = null;
    gainNode = null;
    compressorNode = null;
    analyserNode = null;
    activeStreamId = '';
    activeTrackIdsKey = '';
    activeBoosted = false;
  };

  const attachStateListener = (ctx: AudioContext) => {
    if (boundCtx === ctx && boundStateChange) return;
    detachStateListener();
    const onStateChange = () => {
      syncElementMute();
      if (activeBoosted && gainNode && ctx.state === 'running') {
        gainNode.gain.setTargetAtTime(SPEAKER_BOOST_GAIN, ctx.currentTime, 0.02);
      }
      if (activeBoosted && presenceFilterNode && ctx.state === 'running') {
        presenceFilterNode.gain.setTargetAtTime(SPEAKER_BOOST_PRESENCE_DB, ctx.currentTime, 0.02);
      }
    };
    boundCtx = ctx;
    boundStateChange = onStateChange;
    try {
      ctx.addEventListener('statechange', onStateChange);
    } catch {}
  };

  const ensureContextRunning = (ctx: AudioContext) => {
    if (ctx.state === 'suspended') {
      ctx.resume()
        .then(() => {
          syncElementMute();
        })
        .catch(() => {
          syncElementMute();
        });
    }
  };

  const startEnergyProbe = (analyser: AnalyserNode) => {
    stopProbe();
    const data = new Uint8Array(analyser.fftSize);
    probeTimer = setInterval(() => {
      if (!activeBoosted || !boundCtx || boundCtx.state !== 'running') {
        if (boostVerifiedLive) {
          boostVerifiedLive = false;
          syncElementMute();
        }
        return;
      }
      analyser.getByteTimeDomainData(data);
      let maxDev = 0;
      for (let i = 0; i < data.length; i++) {
        const dev = Math.abs(data[i] - 128);
        if (dev > maxDev) maxDev = dev;
      }
      if (maxDev > 2 && !boostVerifiedLive) {
        boostVerifiedLive = true;
        syncElementMute();
      }
    }, 180);
  };

  const applyToElement = (
    stream: MediaStream | null,
    audioEl: HTMLAudioElement | null,
    enabled: boolean
  ) => {
    currentAudioEl = audioEl;

    if (!stream || stream.getAudioTracks().length === 0) {
      disconnectPipeline();
      if (audioEl) {
        audioEl.muted = false;
        audioEl.volume = 1;
      }
      return;
    }

    if (!enabled || isIOSLike) {
      disconnectPipeline();
      if (audioEl) {
        audioEl.muted = false;
        audioEl.volume = 1;
      }
      return;
    }

    const ctx = getOrCreateBoostContext();
    if (!ctx) {
      disconnectPipeline();
      if (audioEl) {
        audioEl.muted = false;
        audioEl.volume = 1;
      }
      return;
    }

    const trackIdsKey = stream
      .getAudioTracks()
      .map((t) => t.id)
      .sort()
      .join(',');

    if (
      activeBoosted &&
      sourceNode &&
      gainNode &&
      presenceFilterNode &&
      activeStreamId === stream.id &&
      activeTrackIdsKey === trackIdsKey &&
      boundCtx === ctx
    ) {
      gainNode.gain.setTargetAtTime(SPEAKER_BOOST_GAIN, ctx.currentTime, 0.02);
      presenceFilterNode.gain.setTargetAtTime(SPEAKER_BOOST_PRESENCE_DB, ctx.currentTime, 0.02);
      syncElementMute();
      ensureContextRunning(ctx);
      return;
    }

    disconnectPipeline();

    try {
      const clonedAudioStream = new MediaStream(stream.getAudioTracks());
      const src = ctx.createMediaStreamSource(clonedAudioStream);

      const presence = ctx.createBiquadFilter();
      presence.type = 'peaking';
      presence.frequency.value = 2200;
      presence.Q.value = 1.0;
      presence.gain.value = SPEAKER_BOOST_PRESENCE_DB;

      const gain = ctx.createGain();
      gain.gain.value = SPEAKER_BOOST_GAIN;

      // Transparent peak safety limiter so normal speech actually gets louder
      // instead of getting crushed back down by a low compressor threshold.
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -2;
      compressor.knee.value = 6;
      compressor.ratio.value = 12;
      compressor.attack.value = 0.002;
      compressor.release.value = 0.12;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;

      src.connect(presence);
      presence.connect(gain);
      gain.connect(compressor);
      compressor.connect(analyser);
      analyser.connect(ctx.destination);

      sourceNode = src;
      presenceFilterNode = presence;
      gainNode = gain;
      compressorNode = compressor;
      analyserNode = analyser;
      activeStreamId = stream.id;
      activeTrackIdsKey = trackIdsKey;
      activeBoosted = true;

      attachStateListener(ctx);
      syncElementMute();
      ensureContextRunning(ctx);
      startEnergyProbe(analyser);
    } catch {
      disconnectPipeline();
      if (audioEl) {
        audioEl.muted = false;
        audioEl.volume = 1;
      }
    }
  };

  return {
    update: applyToElement,
    unlock: () => {
      const ctx = getOrCreateBoostContext();
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        ctx.resume()
          .then(() => {
            syncElementMute();
          })
          .catch(() => {
            syncElementMute();
          });
      } else {
        syncElementMute();
      }
    },
    dispose: () => {
      const el = currentAudioEl;
      disconnectPipeline();
      currentAudioEl = null;
      if (el) {
        el.muted = false;
        el.volume = 1;
      }
    },
  };
}
