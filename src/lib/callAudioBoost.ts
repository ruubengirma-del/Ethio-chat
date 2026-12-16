/**
 * Call Speaker Boost (2x Loud Audio) utility for Chat & Team voice/video calls.
 * Routes remote WebRTC audio streams through a Web Audio GainNode + DynamicsCompressorNode
 * when Speaker Boost is enabled so call sound doubles smoothly without harsh clipping.
 */

const CALL_SPEAKER_BOOST_STORAGE_KEY = 'ethio_call_speaker_boost';
export const SPEAKER_BOOST_GAIN = 2.2;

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
  let gainNode: GainNode | null = null;
  let compressorNode: DynamicsCompressorNode | null = null;
  let activeStreamId = '';
  let activeTrackIdsKey = '';
  let activeBoosted = false;

  const disconnectPipeline = () => {
    try {
      sourceNode?.disconnect();
    } catch {}
    try {
      gainNode?.disconnect();
    } catch {}
    try {
      compressorNode?.disconnect();
    } catch {}
    sourceNode = null;
    gainNode = null;
    compressorNode = null;
    activeStreamId = '';
    activeTrackIdsKey = '';
    activeBoosted = false;
  };

  const applyToElement = (
    stream: MediaStream | null,
    audioEl: HTMLAudioElement | null,
    enabled: boolean
  ) => {
    if (!stream || stream.getAudioTracks().length === 0) {
      disconnectPipeline();
      if (audioEl) {
        audioEl.muted = false;
        audioEl.volume = 1;
      }
      return;
    }

    if (!enabled) {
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
      activeStreamId === stream.id &&
      activeTrackIdsKey === trackIdsKey
    ) {
      gainNode.gain.setTargetAtTime(SPEAKER_BOOST_GAIN, ctx.currentTime, 0.02);
      if (audioEl) {
        // Keep <audio> element playing muted so browser keeps decoding the WebRTC stream
        audioEl.muted = true;
      }
      return;
    }

    disconnectPipeline();

    try {
      const clonedAudioStream = new MediaStream(stream.getAudioTracks());
      const src = ctx.createMediaStreamSource(clonedAudioStream);
      const gain = ctx.createGain();
      gain.gain.value = SPEAKER_BOOST_GAIN;

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -12;
      compressor.knee.value = 14;
      compressor.ratio.value = 6;
      compressor.attack.value = 0.003;
      compressor.release.value = 0.16;

      src.connect(gain);
      gain.connect(compressor);
      compressor.connect(ctx.destination);

      sourceNode = src;
      gainNode = gain;
      compressorNode = compressor;
      activeStreamId = stream.id;
      activeTrackIdsKey = trackIdsKey;
      activeBoosted = true;

      if (audioEl) {
        audioEl.muted = true;
      }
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
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
    },
    dispose: disconnectPipeline,
  };
}
