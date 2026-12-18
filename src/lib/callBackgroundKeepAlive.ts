import { useEffect, useRef } from 'react';

interface CallBackgroundKeepAliveOptions {
  /** Whether a call or live stage is currently CONNECTED and active (NOT merely ringing). */
  active: boolean;
  /** Title displayed in OS media notification (caller or team name). */
  title: string;
  /** Subtitle / artist displayed in OS media notification. */
  subtitle: string;
  /** Whether video is active (used for MediaSession album label). */
  isVideo?: boolean;
  /** Artwork URL for OS media notification. */
  artworkUrl?: string;
  /** Called when returning to foreground from hidden state or OS presses play/resume. */
  onResumeAudio: () => void;
  /** Optional handler invoked only if OS explicitly invokes the 'hangup' call control. */
  onHangUp?: () => void;
  /** Optional handler invoked if OS media controls toggle microphone mute. */
  onToggleMute?: () => void;
  /** Optional remote video ref for automatic PiP when leaving the app. */
  pipVideoRef?: React.RefObject<HTMLVideoElement | null>;
  /** Whether auto video Picture-in-Picture should be attempted when leaving the app. */
  enableAutoVideoPiP?: boolean;
}

interface WakeLockSentinelLike {
  released?: boolean;
  release: () => Promise<void>;
}

/**
 * Generates a tiny silent WAV data URI (1s, 8kHz mono 8-bit PCM = ~8KB)
 * so Android/Chrome keeps the MediaSession & background audio thread alive
 * when the user switches away to another app during an active call.
 */
let cachedSilentWavUrl: string | null = null;
function getSilentWavDataUrl(): string {
  if (cachedSilentWavUrl) return cachedSilentWavUrl;

  const sampleRate = 8000;
  const numSamples = sampleRate; // 1 second
  const buffer = new ArrayBuffer(44 + numSamples);
  const view = new DataView(buffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + numSamples, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate, true);
  view.setUint16(32, 1, true);
  view.setUint16(34, 8, true);
  writeString(36, 'data');
  view.setUint32(40, numSamples, true);

  for (let i = 0; i < numSamples; i++) {
    view.setUint8(44 + i, 128);
  }

  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  cachedSilentWavUrl = `data:audio/wav;base64,${btoa(binary)}`;
  return cachedSilentWavUrl;
}

export function isPictureInPictureSupported(): boolean {
  if (typeof document === 'undefined') return false;
  return Boolean(
    document.pictureInPictureEnabled &&
      typeof HTMLVideoElement !== 'undefined' &&
      'requestPictureInPicture' in HTMLVideoElement.prototype
  );
}

export async function toggleElementPictureInPicture(
  videoEl: HTMLVideoElement | null
): Promise<boolean> {
  if (!videoEl || !isPictureInPictureSupported()) return false;
  try {
    if (document.pictureInPictureElement === videoEl) {
      await document.exitPictureInPicture();
      return false;
    }
    if (videoEl.readyState < 2) {
      await videoEl.play().catch(() => {});
    }
    await videoEl.requestPictureInPicture();
    return true;
  } catch {
    return false;
  }
}

export function useCallBackgroundKeepAlive({
  active,
  title,
  subtitle,
  isVideo = false,
  artworkUrl,
  onResumeAudio,
  onHangUp,
  onToggleMute,
  pipVideoRef,
  enableAutoVideoPiP = false,
}: CallBackgroundKeepAliveOptions): void {
  const resumeRef = useRef(onResumeAudio);
  const hangUpRef = useRef(onHangUp);
  const toggleMuteRef = useRef(onToggleMute);
  const autoPiPRef = useRef(enableAutoVideoPiP);
  const pipVideoRefHolder = useRef(pipVideoRef);

  resumeRef.current = onResumeAudio;
  hangUpRef.current = onHangUp;
  toggleMuteRef.current = onToggleMute;
  autoPiPRef.current = enableAutoVideoPiP;
  pipVideoRefHolder.current = pipVideoRef;

  // Keep silent looping audio element alive ONLY during connected calls so mobile OS
  // treats the tab as ongoing media playback without interfering with ringing or mic permissions.
  useEffect(() => {
    if (!active || typeof window === 'undefined') return;

    let keepAliveAudio: HTMLAudioElement | null = null;
    try {
      keepAliveAudio = new Audio(getSilentWavDataUrl());
      keepAliveAudio.loop = true;
      keepAliveAudio.volume = 0.005;
      keepAliveAudio.setAttribute('playsinline', 'true');
      keepAliveAudio.setAttribute('preload', 'auto');
    } catch {
      keepAliveAudio = null;
    }

    const tryStartKeepAlive = () => {
      try {
        keepAliveAudio?.play().catch(() => {
          // Autoplay may wait until the next user tap
        });
      } catch {
        // ignore
      }
    };

    tryStartKeepAlive();

    const onGesture = () => tryStartKeepAlive();
    window.addEventListener('pointerdown', onGesture, { passive: true, once: true });
    window.addEventListener('keydown', onGesture, { passive: true, once: true });

    let wakeLock: WakeLockSentinelLike | null = null;
    const requestWakeLock = async () => {
      try {
        const nav = navigator as Navigator & {
          wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinelLike> };
        };
        if (nav.wakeLock && document.visibilityState === 'visible') {
          wakeLock = await nav.wakeLock.request('screen');
        }
      } catch {
        // Wake lock unsupported or denied
      }
    };
    void requestWakeLock();

    let wasHidden = document.hidden;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        wasHidden = true;
        // Attempt OS-level video Picture-in-Picture when user leaves the app
        const videoEl = pipVideoRefHolder.current?.current || null;
        if (
          autoPiPRef.current &&
          videoEl &&
          isPictureInPictureSupported() &&
          document.pictureInPictureElement !== videoEl &&
          videoEl.srcObject &&
          videoEl.readyState >= 2
        ) {
          videoEl.requestPictureInPicture().catch(() => {
            // Browser policy may reject automatic PiP without prior gesture
          });
        }
        tryStartKeepAlive();
        return;
      }

      // Returned from background: exit PiP cleanly, re-acquire wake lock, resume call audio
      if (wasHidden) {
        wasHidden = false;
        if (document.pictureInPictureElement) {
          document.exitPictureInPicture().catch(() => {});
        }
        if (!wakeLock || wakeLock.released) {
          void requestWakeLock();
        }
        tryStartKeepAlive();
        resumeRef.current();
      }
    };

    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted || wasHidden) {
        wasHidden = false;
        tryStartKeepAlive();
        resumeRef.current();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pageshow', handlePageShow);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pageshow', handlePageShow);
      window.removeEventListener('pointerdown', onGesture);
      window.removeEventListener('keydown', onGesture);

      try {
        if (keepAliveAudio) {
          keepAliveAudio.pause();
          keepAliveAudio.src = '';
        }
      } catch {
        // Ignore cleanup errors
      }

      if (wakeLock && !wakeLock.released) {
        wakeLock.release().catch(() => {});
      }

      const activePip = document.pictureInPictureElement;
      if (activePip && activePip === pipVideoRefHolder.current?.current) {
        document.exitPictureInPicture().catch(() => {});
      }
    };
  }, [active]);

  // Register MediaSession metadata & ongoing call controls so Android shows a
  // persistent call notification when the user switches to another app.
  // Never bind generic 'stop' to hang up — Android Chrome can fire 'stop' on focus changes!
  useEffect(() => {
    if (!active || typeof navigator === 'undefined' || !('mediaSession' in navigator)) {
      return;
    }

    const ms = navigator.mediaSession;
    const safeArtworkSrc =
      artworkUrl && /^https?:\/\//i.test(artworkUrl) ? artworkUrl : '/pwa-192x192.png';

    try {
      ms.metadata = new MediaMetadata({
        title: title || 'Ethio Chat Call',
        artist: subtitle,
        album: isVideo ? 'Video Call' : 'Audio Call',
        artwork: [
          {
            src: safeArtworkSrc,
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
          },
        ],
      });
      ms.playbackState = 'playing';
    } catch {
      // Ignore MediaMetadata failures
    }

    const setHandler = (action: string, handler: (() => void) | null) => {
      try {
        ms.setActionHandler(action as MediaSessionAction, handler);
      } catch {
        // Unsupported action name on this browser
      }
    };

    setHandler('play', () => {
      try {
        ms.playbackState = 'playing';
      } catch {}
      resumeRef.current();
    });
    setHandler('pause', () => {
      try {
        ms.playbackState = 'playing';
      } catch {}
      resumeRef.current();
    });
    setHandler('hangup', () => hangUpRef.current?.());
    setHandler('togglemicrophone', () => toggleMuteRef.current?.());

    return () => {
      setHandler('play', null);
      setHandler('pause', null);
      setHandler('hangup', null);
      setHandler('togglemicrophone', null);
      try {
        ms.metadata = null;
        ms.playbackState = 'none';
      } catch {
        // Ignore cleanup failures
      }
    };
  }, [active, title, subtitle, isVideo, artworkUrl]);
}
