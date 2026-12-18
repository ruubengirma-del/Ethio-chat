import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CallSession } from '../../types';
import { db } from '../../lib/firebase';
import {
  doc,
  onSnapshot,
  updateDoc,
  collection,
  addDoc,
} from 'firebase/firestore';
import {
  Phone,
  PhoneOff,
  Video,
  VideoOff,
  Mic,
  MicOff,
  RefreshCw,
  ShieldAlert,
  Volume2,
  Volume1,
  X,
  Minimize2,
  Maximize2,
  PictureInPicture2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useBackHandler } from '../../lib/backNavigation';
import {
  acquireMediaWithFallback,
  acquireVideoTrackOnly,
  consumePrimedStream,
} from '../../lib/mediaPermissions';
import { getRtcConfiguration } from '../../lib/rtcConfig';
import {
  startIncomingRingtone,
  startRingbackTone,
  stopCallSounds,
  unlockCallAudio,
} from '../../lib/callSounds';
import { WsMediaRelay } from '../../lib/wsMediaRelay';
import {
  createStreamSpeakerBoostHandle,
  getStoredCallSpeakerBoost,
  setStoredCallSpeakerBoost,
  SPEAKER_BOOST_GAIN,
} from '../../lib/callAudioBoost';
import { DraggableFloatingPiP } from '../common/DraggableFloatingPiP';
import {
  isPictureInPictureSupported,
  toggleElementPictureInPicture,
  useCallBackgroundKeepAlive,
} from '../../lib/callBackgroundKeepAlive';

interface CallModalProps {
  call: CallSession | null;
  currentUserId: string;
  onClose: () => void;
}

interface SignalingPayload {
  type: string;
  sdp: string;
  by?: string;
  seq?: number;
}

function findTransceiverByKind(
  pc: RTCPeerConnection,
  kind: 'audio' | 'video'
): RTCRtpTransceiver | undefined {
  return pc
    .getTransceivers()
    .find(
      (t) =>
        t.receiver?.track?.kind === kind ||
        t.sender?.track?.kind === kind
    );
}

function getSignalKey(sig?: SignalingPayload | null): string {
  if (!sig?.sdp) return '';
  return `${sig.seq ?? 0}:${sig.sdp.length}:${sig.sdp.slice(0, 64)}`;
}

export const CallModal: React.FC<CallModalProps> = ({ call, currentUserId, onClose }) => {
  const { userProfile, updateUserProfileData } = useAuth();
  const [liveCall, setLiveCall] = useState<CallSession | null>(call);
  const [micMuted, setMicMuted] = useState(false);
  const [speakerBoost, setSpeakerBoost] = useState<boolean>(() =>
    getStoredCallSpeakerBoost(userProfile?.callSpeakerBoost)
  );
  const [cameraOff, setCameraOff] = useState(call?.callType !== 'video');
  const [cameraFacing, setCameraFacing] = useState<'user' | 'environment'>('user');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [retryingMedia, setRetryingMedia] = useState(false);
  const [localStreamState, setLocalStreamState] = useState<MediaStream | null>(null);
  const [hasRemoteVideo, setHasRemoteVideo] = useState(false);
  const [remoteVideoDecoded, setRemoteVideoDecoded] = useState(false);
  const [remoteRelayFrame, setRemoteRelayFrame] = useState<string | null>(null);
  const [relayConnected, setRelayConnected] = useState(false);
  const [relayAudioReceiving, setRelayAudioReceiving] = useState(false);
  const [p2pAudioLive, setP2pAudioLive] = useState(false);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [iceConnected, setIceConnected] = useState(false);
  const [allowRelayFallback, setAllowRelayFallback] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const relayRef = useRef<WsMediaRelay | null>(null);
  const remoteTracksRef = useRef<Map<string, MediaStreamTrack>>(new Map());
  const speakerBoostHandleRef = useRef(createStreamSpeakerBoostHandle());
  const speakerBoostRef = useRef(speakerBoost);
  const remoteAudioStreamRef = useRef<MediaStream | null>(null);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const appliedAnswerKeyRef = useRef<string>('');
  const appliedOfferKeyRef = useRef<string>('');
  const pendingIceCandidatesRef = useRef<RTCIceCandidateInit[]>([]);
  const unsubCandidatesRef = useRef<(() => void) | null>(null);
  const makingOfferRef = useRef<boolean>(false);
  const signalingChainRef = useRef<Promise<void>>(Promise.resolve());
  const acceptedRef = useRef<boolean>(false);
  const iceRestartTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const endCallHandlerRef = useRef<(status?: 'ended' | 'declined') => void>(() => {});
  const toggleMuteHandlerRef = useRef<() => void>(() => {});

  const isCaller = call?.callerId === currentUserId;
  const isPolite = !isCaller;
  const isVideo = (liveCall?.callType || call?.callType) === 'video';
  const callId = call?.callId || '';
  const peerUserId = isCaller ? (liveCall?.calleeId || call?.calleeId || '') : (liveCall?.callerId || call?.callerId || '');

  useEffect(() => {
    speakerBoostRef.current = speakerBoost;
    relayRef.current?.setOutputGain(speakerBoost ? SPEAKER_BOOST_GAIN : 1);
    speakerBoostHandleRef.current.update(
      remoteAudioStreamRef.current,
      remoteAudioRef.current,
      speakerBoost
    );
  }, [speakerBoost]);

  useEffect(() => {
    if (typeof userProfile?.callSpeakerBoost === 'boolean') {
      setSpeakerBoost(userProfile.callSpeakerBoost);
      setStoredCallSpeakerBoost(userProfile.callSpeakerBoost);
    }
  }, [userProfile?.callSpeakerBoost]);

  useEffect(() => {
    return () => {
      speakerBoostHandleRef.current.dispose();
    };
  }, []);

  useEffect(() => {
    setIsMinimized(false);
  }, [callId]);

  useBackHandler(Boolean(call && liveCall && !isMinimized), () => {
    setIsMinimized(true);
  });

  const enqueueSignaling = useCallback((fn: () => Promise<void>) => {
    signalingChainRef.current = signalingChainRef.current.then(fn).catch(() => {});
    return signalingChainRef.current;
  }, []);

  const syncRemoteMediaElements = useCallback(() => {
    const allTracks = Array.from(remoteTracksRef.current.values()).filter(
      (t) => t.readyState === 'live'
    );
    const audioTracks = allTracks.filter((t) => t.kind === 'audio');
    const videoTracks = allTracks.filter((t) => t.kind === 'video');

    const hasActiveVideo = videoTracks.some((t) => !t.muted);
    setHasRemoteVideo(hasActiveVideo);
    setP2pAudioLive(audioTracks.some((t) => !t.muted));

    if (remoteAudioRef.current) {
      if (audioTracks.length > 0) {
        const audioStream = new MediaStream(audioTracks);
        remoteAudioStreamRef.current = audioStream;
        remoteAudioRef.current.srcObject = audioStream;
        remoteAudioRef.current.muted = speakerBoostRef.current;
        remoteAudioRef.current.volume = 1;
        speakerBoostHandleRef.current.update(
          audioStream,
          remoteAudioRef.current,
          speakerBoostRef.current
        );
        remoteAudioRef.current
          .play()
          .then(() => setAudioBlocked(false))
          .catch((err) => {
            if (err && err.name === 'NotAllowedError') {
              setAudioBlocked(true);
            }
          });
      } else {
        remoteAudioStreamRef.current = null;
        speakerBoostHandleRef.current.update(null, remoteAudioRef.current, false);
        remoteAudioRef.current.srcObject = null;
      }
    }

    if (remoteVideoRef.current) {
      if (videoTracks.length > 0) {
        const videoStream = new MediaStream(videoTracks);
        remoteVideoRef.current.srcObject = videoStream;
        remoteVideoRef.current.play().catch(() => {});
      } else {
        remoteVideoRef.current.srcObject = null;
        setRemoteVideoDecoded(false);
      }
    }
  }, []);

  const attachRemoteStreamTrack = useCallback(
    (track: MediaStreamTrack) => {
      remoteTracksRef.current.set(track.id, track);

      track.onunmute = () => {
        syncRemoteMediaElements();
      };
      track.onmute = () => {
        syncRemoteMediaElements();
      };
      track.onended = () => {
        remoteTracksRef.current.delete(track.id);
        syncRemoteMediaElements();
      };

      syncRemoteMediaElements();
    },
    [syncRemoteMediaElements]
  );

  const unlockAudioPlayback = useCallback(() => {
    unlockCallAudio();
    speakerBoostHandleRef.current.unlock();
    relayRef.current?.unlockAudio();
    setAudioBlocked(false);
    if (remoteAudioRef.current && remoteAudioRef.current.srcObject) {
      remoteAudioRef.current.muted = speakerBoostRef.current;
      remoteAudioRef.current.volume = 1;
      speakerBoostHandleRef.current.update(
        remoteAudioStreamRef.current,
        remoteAudioRef.current,
        speakerBoostRef.current
      );
      remoteAudioRef.current
        .play()
        .then(() => setAudioBlocked(false))
        .catch(() => {});
    }
    if (remoteVideoRef.current && remoteVideoRef.current.srcObject) {
      remoteVideoRef.current.play().catch(() => {});
    }
  }, []);

  const handleToggleSpeakerBoost = useCallback(() => {
    const next = !speakerBoostRef.current;
    speakerBoostHandleRef.current.unlock();
    relayRef.current?.unlockAudio();
    setSpeakerBoost(next);
    setStoredCallSpeakerBoost(next);
    updateUserProfileData({ callSpeakerBoost: next });
  }, [updateUserProfileData]);

  const callKeepAliveActive = Boolean(
    call && liveCall && (liveCall.status === 'active' || liveCall.status === 'ringing')
  );
  const callKeepAliveTitle = isCaller
    ? liveCall?.calleeDisplayName || call?.calleeDisplayName || 'Ethio Chat Call'
    : liveCall?.callerDisplayName || call?.callerDisplayName || 'Ethio Chat Call';
  const callKeepAlivePhoto = isCaller
    ? liveCall?.calleePhotoURL || call?.calleePhotoURL
    : liveCall?.callerPhotoURL || call?.callerPhotoURL;

  useCallBackgroundKeepAlive({
    active: callKeepAliveActive,
    title: callKeepAliveTitle,
    subtitle: isVideo ? 'Ethio Chat · Video Call' : 'Ethio Chat · Audio Call',
    isVideo,
    artworkUrl: callKeepAlivePhoto || undefined,
    onResumeAudio: unlockAudioPlayback,
    onHangUp: () => {
      endCallHandlerRef.current(
        !isCaller && liveCall?.status === 'ringing' ? 'declined' : 'ended'
      );
    },
    onToggleMute: () => toggleMuteHandlerRef.current(),
    pipVideoRef: remoteVideoRef,
    enableAutoVideoPiP: isVideo && hasRemoteVideo && remoteVideoDecoded,
  });

  const handleTogglePiP = useCallback(() => {
    void toggleElementPictureInPicture(remoteVideoRef.current);
  }, []);

  // Keep local PiP video element attached reliably even if mounted after stream acquisition or minimize toggle
  useEffect(() => {
    const el = localVideoRef.current;
    if (!el) return;
    if (localStreamState && !cameraOff && localStreamState.getVideoTracks().length > 0) {
      el.srcObject = new MediaStream(localStreamState.getVideoTracks());
      el.play().catch(() => {});
    } else {
      el.srcObject = null;
    }
  }, [localStreamState, cameraOff, isVideo, isMinimized]);

  // Re-sync remote video when remoteVideoRef mounts, callType updates, or view toggles minimize/expand
  useEffect(() => {
    syncRemoteMediaElements();
  }, [isVideo, hasRemoteVideo, isMinimized, syncRemoteMediaElements]);

  const flushPendingIce = async (pc: RTCPeerConnection) => {
    if (!pc.remoteDescription) return;
    const queued = [...pendingIceCandidatesRef.current];
    pendingIceCandidatesRef.current = [];
    for (const cand of queued) {
      await pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
    }
  };

  const bindTracksToPeerConnection = async (
    pc: RTCPeerConnection,
    stream: MediaStream | null,
    wantVideoTransceiver: boolean
  ) => {
    const audioTrack = stream?.getAudioTracks()[0] || null;
    const videoTrack = stream?.getVideoTracks()[0] || null;

    const existingAudio = findTransceiverByKind(pc, 'audio');
    if (existingAudio) {
      if (audioTrack && (existingAudio.direction === 'recvonly' || existingAudio.direction === 'inactive')) {
        existingAudio.direction = 'sendrecv';
      }
      await existingAudio.sender.replaceTrack(audioTrack).catch(() => {});
    } else if (audioTrack && stream) {
      pc.addTrack(audioTrack, stream);
    } else {
      pc.addTransceiver('audio', { direction: 'sendrecv' });
    }

    if (wantVideoTransceiver || videoTrack) {
      const existingVideo = findTransceiverByKind(pc, 'video');
      if (existingVideo) {
        if (videoTrack && (existingVideo.direction === 'recvonly' || existingVideo.direction === 'inactive')) {
          existingVideo.direction = 'sendrecv';
        }
        await existingVideo.sender.replaceTrack(videoTrack).catch(() => {});
      } else if (videoTrack && stream) {
        pc.addTrack(videoTrack, stream);
      } else {
        pc.addTransceiver('video', { direction: 'sendrecv' });
      }
    }
  };

  const sendRenegotiationOffer = useCallback(
    async (pc: RTCPeerConnection, targetCallId: string) => {
      if (!targetCallId || pc.signalingState === 'closed') return;
      await enqueueSignaling(async () => {
        if (pc.signalingState !== 'stable') return;
        makingOfferRef.current = true;
        try {
          const offerDesc = await pc.createOffer();
          if (pc.signalingState !== 'stable') return;
          await pc.setLocalDescription(offerDesc);
          const payload: SignalingPayload = {
            type: offerDesc.type,
            sdp: offerDesc.sdp || '',
            by: currentUserId,
            seq: Date.now(),
          };
          await updateDoc(doc(db, 'calls', targetCallId), {
            offer: payload,
            updatedAt: new Date().toISOString(),
          }).catch(() => {});
        } finally {
          makingOfferRef.current = false;
        }
      });
    },
    [currentUserId, enqueueSignaling]
  );

  const wirePeerConnectionHandlers = useCallback(
    (pc: RTCPeerConnection, targetCallId: string, candidateSubcollection: 'callerCandidates' | 'calleeCandidates') => {
      pc.ontrack = (event) => {
        attachRemoteStreamTrack(event.track);
      };

      const candRef = collection(db, 'calls', targetCallId, candidateSubcollection);
      pc.onicecandidate = (ev) => {
        if (ev.candidate) {
          addDoc(candRef, ev.candidate.toJSON()).catch(() => {});
        }
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'connected') {
          setIceConnected(true);
        }
      };

      pc.oniceconnectionstatechange = () => {
        const state = pc.iceConnectionState;
        if (state === 'connected' || state === 'completed') {
          setIceConnected(true);
          if (iceRestartTimerRef.current) {
            clearTimeout(iceRestartTimerRef.current);
            iceRestartTimerRef.current = null;
          }
        } else if (state === 'disconnected') {
          if (!iceRestartTimerRef.current) {
            iceRestartTimerRef.current = setTimeout(() => {
              iceRestartTimerRef.current = null;
              if (pc.signalingState !== 'closed' && (pc.iceConnectionState === 'disconnected' || pc.iceConnectionState === 'failed')) {
                try {
                  pc.restartIce();
                  if (isCaller) void sendRenegotiationOffer(pc, targetCallId);
                } catch {}
              }
            }, 4000);
          }
        } else if (state === 'failed') {
          setIceConnected(false);
          try {
            pc.restartIce();
            if (isCaller) void sendRenegotiationOffer(pc, targetCallId);
          } catch {}
        } else if (state === 'closed') {
          setIceConnected(false);
        }
      };
    },
    [attachRemoteStreamTrack, isCaller, sendRenegotiationOffer]
  );

  const cleanupMedia = useCallback(() => {
    stopCallSounds();
    if (iceRestartTimerRef.current) {
      clearTimeout(iceRestartTimerRef.current);
      iceRestartTimerRef.current = null;
    }
    try {
      relayRef.current?.destroy();
    } catch {}
    relayRef.current = null;
    setRelayConnected(false);
    setRelayAudioReceiving(false);
    setRemoteRelayFrame(null);
    setAllowRelayFallback(false);
    setRemoteVideoDecoded(false);
    setP2pAudioLive(false);

    try {
      unsubCandidatesRef.current?.();
    } catch {}
    unsubCandidatesRef.current = null;
    try {
      localStreamRef.current?.getTracks().forEach((tr) => tr.stop());
    } catch {}
    localStreamRef.current = null;
    setLocalStreamState(null);
    remoteTracksRef.current.clear();
    remoteAudioStreamRef.current = null;
    speakerBoostHandleRef.current.dispose();
    setHasRemoteVideo(false);
    setAudioBlocked(false);
    setIceConnected(false);
    if (remoteAudioRef.current) remoteAudioRef.current.srcObject = null;
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
    if (localVideoRef.current) localVideoRef.current.srcObject = null;
    try {
      pcRef.current?.close();
    } catch {}
    pcRef.current = null;
    appliedAnswerKeyRef.current = '';
    appliedOfferKeyRef.current = '';
    pendingIceCandidatesRef.current = [];
    makingOfferRef.current = false;
    acceptedRef.current = false;
  }, []);

  // Process remote Firestore signaling (offers & answers from the other user) cleanly via Perfect Negotiation
  const handleRemoteSignalingSnapshot = useCallback(
    (data: CallSession) => {
      const pc = pcRef.current;
      if (!pc || pc.signalingState === 'closed') return;
      if (!isCaller && !acceptedRef.current && data.status !== 'active') return;

      const remoteOffer = data.offer as SignalingPayload | undefined;
      const offerFromOther = Boolean(
        remoteOffer?.sdp &&
          (remoteOffer.by ? remoteOffer.by !== currentUserId : !isCaller)
      );
      const offerKey = getSignalKey(remoteOffer);

      if (offerFromOther && offerKey && offerKey !== appliedOfferKeyRef.current) {
        appliedOfferKeyRef.current = offerKey;
        void enqueueSignaling(async () => {
          if (pc.signalingState === 'closed') return;
          const offerCollision =
            makingOfferRef.current || pc.signalingState !== 'stable';
          if (offerCollision && !isPolite) {
            return;
          }
          if (offerCollision && pc.signalingState !== 'stable') {
            await pc.setLocalDescription({ type: 'rollback' }).catch(() => {});
          }
          await pc.setRemoteDescription(
            new RTCSessionDescription({
              type: remoteOffer!.type as RTCSdpType,
              sdp: remoteOffer!.sdp,
            })
          );
          await bindTracksToPeerConnection(
            pc,
            localStreamRef.current,
            data.callType === 'video'
          );
          await flushPendingIce(pc);
          const answerDesc = await pc.createAnswer();
          await pc.setLocalDescription(answerDesc);
          const answerPayload: SignalingPayload = {
            type: answerDesc.type,
            sdp: answerDesc.sdp || '',
            by: currentUserId,
            seq: Date.now(),
          };
          await updateDoc(doc(db, 'calls', data.callId), {
            answer: answerPayload,
            ...(data.status === 'ringing' ? { status: 'active' } : {}),
            updatedAt: new Date().toISOString(),
          }).catch(() => {});
        });
      }

      const remoteAnswer = data.answer as SignalingPayload | undefined;
      const answerFromOther = Boolean(
        remoteAnswer?.sdp &&
          (remoteAnswer.by ? remoteAnswer.by !== currentUserId : isCaller)
      );
      const answerKey = getSignalKey(remoteAnswer);

      if (answerFromOther && answerKey && answerKey !== appliedAnswerKeyRef.current) {
        appliedAnswerKeyRef.current = answerKey;
        void enqueueSignaling(async () => {
          if (pc.signalingState === 'closed') return;
          if (pc.signalingState !== 'have-local-offer') return;
          await pc.setRemoteDescription(
            new RTCSessionDescription({
              type: remoteAnswer!.type as RTCSdpType,
              sdp: remoteAnswer!.sdp,
            })
          );
          await flushPendingIce(pc);
        });
      }
    },
    [currentUserId, enqueueSignaling, isCaller, isPolite]
  );

  // Keep liveCall & signaling synced with Firestore
  useEffect(() => {
    if (!call) return;
    setLiveCall(call);
    const unsub = onSnapshot(doc(db, 'calls', call.callId), (snap) => {
      if (snap.exists()) {
        const updated = snap.data() as CallSession;
        setLiveCall(updated);
        if (updated.status === 'ended' || updated.status === 'declined') {
          cleanupMedia();
          setTimeout(() => onClose(), 800);
          return;
        }
        handleRemoteSignalingSnapshot(updated);
      }
    });
    return () => unsub();
  }, [call?.callId, cleanupMedia, handleRemoteSignalingSnapshot]);

  // Play Ringback tone (caller) or Incoming Ringtone (callee) strictly while ringing
  useEffect(() => {
    if (!liveCall) {
      stopCallSounds();
      return;
    }
    if (liveCall.status === 'ringing') {
      if (isCaller) {
        startRingbackTone();
      } else {
        startIncomingRingtone();
      }
    } else {
      stopCallSounds();
    }
    return () => {
      stopCallSounds();
    };
  }, [liveCall?.status, isCaller]);

  // Real-time WebSocket Audio + Video Relay activates automatically within 1.8s when WebRTC P2P is blocked
  useEffect(() => {
    if (!callId || liveCall?.status !== 'active') {
      relayRef.current?.destroy();
      relayRef.current = null;
      setRelayConnected(false);
      setRelayAudioReceiving(false);
      setRemoteRelayFrame(null);
      setAllowRelayFallback(false);
      return;
    }

    const fallbackTimer = setTimeout(() => {
      setAllowRelayFallback(true);
    }, 1800);

    const relay = new WsMediaRelay(`call_${callId}`, currentUserId, {
      onRelayConnectedChange: (connected) => setRelayConnected(connected),
      onPeerAudioPacket: () => setRelayAudioReceiving(true),
      onPeerVideoFrame: (_fromId, frame) => setRemoteRelayFrame(frame),
      onAutoplayBlocked: () => setAudioBlocked(true),
    });
    relay.setOutputGain(speakerBoostRef.current ? SPEAKER_BOOST_GAIN : 1);
    relayRef.current = relay;

    return () => {
      clearTimeout(fallbackTimer);
      relay.destroy();
      if (relayRef.current === relay) {
        relayRef.current = null;
      }
      setRelayConnected(false);
      setRelayAudioReceiving(false);
      setRemoteRelayFrame(null);
      setAllowRelayFallback(false);
    };
  }, [callId, liveCall?.status, currentUserId]);

  // Keep WS relay synced with local mic/camera tracks and avoid double audio when WebRTC P2P is healthy
  useEffect(() => {
    const relay = relayRef.current;
    if (!relay) return;

    const p2pAudioHealthy = iceConnected && p2pAudioLive;
    const p2pVideoHealthy = iceConnected && hasRemoteVideo && remoteVideoDecoded;

    relay.setSuppressedAudioPeers(p2pAudioHealthy && peerUserId ? [peerUserId] : []);
    relay.setUpstreamPaused({
      audioPaused: !allowRelayFallback && !p2pAudioHealthy ? true : p2pAudioHealthy,
      videoPaused: !allowRelayFallback && !p2pVideoHealthy ? true : p2pVideoHealthy,
    });
    relay.updateMedia(localStreamState, {
      sendAudio: !micMuted,
      sendVideo: isVideo && !cameraOff,
    });
  }, [
    localStreamState,
    micMuted,
    cameraOff,
    isVideo,
    iceConnected,
    p2pAudioLive,
    hasRemoteVideo,
    remoteVideoDecoded,
    allowRelayFallback,
    peerUserId,
    relayConnected,
  ]);

  // Call timer when active
  useEffect(() => {
    if (liveCall?.status !== 'active') {
      setElapsedSec(0);
      return;
    }
    const timer = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [liveCall?.status]);

  // Caller sets up RTCPeerConnection + offer (consuming primed gesture stream if available)
  useEffect(() => {
    if (!call || !isCaller) return;
    let active = true;
    let unsubAnswerCand: (() => void) | null = null;

    const startCaller = async () => {
      const wantVideo = call.callType === 'video';
      const [rtcConfig, primed] = await Promise.all([
        getRtcConfiguration(),
        consumePrimedStream('call', wantVideo),
      ]);
      const res =
        primed ||
        (await acquireMediaWithFallback({
          wantAudio: true,
          wantVideo,
          facingMode: cameraFacing,
        }));

      if (!active) {
        res.stream?.getTracks().forEach((t) => t.stop());
        return;
      }

      localStreamRef.current = res.stream;
      setLocalStreamState(res.stream ? new MediaStream(res.stream.getTracks()) : null);
      setCameraOff(!res.videoGranted);
      setMediaError(res.errorMessage);

      const pc = new RTCPeerConnection(rtcConfig);
      pcRef.current = pc;
      wirePeerConnectionHandlers(pc, call.callId, 'callerCandidates');

      await bindTracksToPeerConnection(pc, res.stream, wantVideo);

      unsubAnswerCand = onSnapshot(
        collection(db, 'calls', call.callId, 'calleeCandidates'),
        (snapshot) => {
          snapshot.docChanges().forEach((change) => {
            if (change.type === 'added') {
              const candData = change.doc.data() as RTCIceCandidateInit;
              if (pc.remoteDescription) {
                pc.addIceCandidate(new RTCIceCandidate(candData)).catch(() => {});
              } else {
                pendingIceCandidatesRef.current.push(candData);
              }
            }
          });
        }
      );

      await sendRenegotiationOffer(pc, call.callId);
    };

    void startCaller();

    return () => {
      active = false;
      unsubAnswerCand?.();
      cleanupMedia();
    };
  }, [call?.callId, isCaller, cleanupMedia, sendRenegotiationOffer, wirePeerConnectionHandlers]);

  // Callee accepts incoming call DIRECTLY inside user click gesture
  const handleAcceptCall = async () => {
    if (!liveCall || acceptedRef.current) return;
    acceptedRef.current = true;
    stopCallSounds();
    unlockAudioPlayback();

    const wantVideo = liveCall.callType === 'video';
    const [rtcConfig, res] = await Promise.all([
      getRtcConfiguration(),
      acquireMediaWithFallback({
        wantAudio: true,
        wantVideo,
        facingMode: cameraFacing,
      }),
    ]);

    localStreamRef.current = res.stream;
    setLocalStreamState(res.stream ? new MediaStream(res.stream.getTracks()) : null);
    setCameraOff(!res.videoGranted);
    setMediaError(res.errorMessage);

    const pc = new RTCPeerConnection(rtcConfig);
    pcRef.current = pc;
    wirePeerConnectionHandlers(pc, liveCall.callId, 'calleeCandidates');

    unsubCandidatesRef.current?.();
    unsubCandidatesRef.current = onSnapshot(
      collection(db, 'calls', liveCall.callId, 'callerCandidates'),
      (snapshot) => {
        snapshot.docChanges().forEach((change) => {
          if (change.type === 'added') {
            const candData = change.doc.data() as RTCIceCandidateInit;
            if (pc.remoteDescription) {
              pc.addIceCandidate(new RTCIceCandidate(candData)).catch(() => {});
            } else {
              pendingIceCandidatesRef.current.push(candData);
            }
          }
        });
      }
    );

    if (liveCall.offer?.sdp) {
      await updateDoc(doc(db, 'calls', liveCall.callId), {
        status: 'active',
        updatedAt: new Date().toISOString(),
      }).catch(() => {});
      handleRemoteSignalingSnapshot({ ...liveCall, status: 'active' });
      return;
    }

    await updateDoc(doc(db, 'calls', liveCall.callId), {
      status: 'active',
      updatedAt: new Date().toISOString(),
    }).catch(() => {});
  };

  // Explicit click-driven Retry when permission was initially blocked
  const handleRetryMedia = async () => {
    if (retryingMedia || !liveCall) return;
    setRetryingMedia(true);
    unlockAudioPlayback();
    try {
      const wantVideo = liveCall.callType === 'video';
      const res = await acquireMediaWithFallback({
        wantAudio: true,
        wantVideo,
        facingMode: cameraFacing,
      });

      if (res.stream) {
        localStreamRef.current?.getTracks().forEach((t) => t.stop());
        res.stream.getAudioTracks().forEach((t) => {
          t.enabled = !micMuted;
        });
        const nextStream = new MediaStream(res.stream.getTracks());
        localStreamRef.current = nextStream;
        setLocalStreamState(nextStream);
        setCameraOff(!res.videoGranted);

        if (pcRef.current && pcRef.current.signalingState !== 'closed') {
          await bindTracksToPeerConnection(pcRef.current, nextStream, wantVideo);
          await sendRenegotiationOffer(pcRef.current, liveCall.callId);
        }
      }
      setMediaError(res.errorMessage);
    } finally {
      setRetryingMedia(false);
    }
  };

  const handleEndCall = async (nextStatus: 'ended' | 'declined' = 'ended') => {
    if (liveCall) {
      await updateDoc(doc(db, 'calls', liveCall.callId), {
        status: nextStatus,
        updatedAt: new Date().toISOString(),
      }).catch(() => {});
    }
    cleanupMedia();
    onClose();
  };

  const toggleMute = async () => {
    unlockAudioPlayback();
    const existingAudio = localStreamRef.current?.getAudioTracks() || [];
    if (existingAudio.length === 0) {
      const res = await acquireMediaWithFallback({ wantAudio: true, wantVideo: false });
      if (res.stream) {
        const audioTrack = res.stream.getAudioTracks()[0];
        if (audioTrack) {
          const stream = localStreamRef.current || new MediaStream();
          stream.addTrack(audioTrack);
          const refreshed = new MediaStream(stream.getTracks());
          localStreamRef.current = refreshed;
          setLocalStreamState(refreshed);
          if (pcRef.current && pcRef.current.signalingState !== 'closed') {
            await bindTracksToPeerConnection(pcRef.current, refreshed, isVideo);
            if (callId) await sendRenegotiationOffer(pcRef.current, callId);
          }
          setMicMuted(false);
          setMediaError(null);
          return;
        }
      }
      if (res.errorMessage) setMediaError(res.errorMessage);
      return;
    }

    const next = !micMuted;
    setMicMuted(next);
    existingAudio.forEach((tr) => {
      tr.enabled = !next;
    });
  };

  // True Hardware Camera ON / OFF without disrupting Mic Audio
  const toggleCam = async () => {
    if (!isVideo) return;
    unlockAudioPlayback();

    if (!cameraOff) {
      const currentStream = localStreamRef.current;
      if (currentStream) {
        currentStream.getVideoTracks().forEach((tr) => {
          tr.stop();
          currentStream.removeTrack(tr);
        });
        const refreshed = new MediaStream(currentStream.getTracks());
        localStreamRef.current = refreshed;
        setLocalStreamState(refreshed);
      }
      if (pcRef.current && pcRef.current.signalingState !== 'closed') {
        const videoTransceiver = findTransceiverByKind(pcRef.current, 'video');
        if (videoTransceiver) {
          await videoTransceiver.sender.replaceTrack(null).catch(() => {});
        }
      }
      setCameraOff(true);
      return;
    }

    // Turn Camera ON directly inside user tap gesture!
    setMediaError(null);
    const { track, errorMessage } = await acquireVideoTrackOnly(cameraFacing);
    if (!track) {
      setCameraOff(true);
      if (errorMessage) setMediaError(errorMessage);
      return;
    }

    const baseStream = localStreamRef.current || new MediaStream();
    baseStream.getVideoTracks().forEach((old) => {
      old.stop();
      baseStream.removeTrack(old);
    });
    baseStream.addTrack(track);
    const nextStream = new MediaStream(baseStream.getTracks());
    localStreamRef.current = nextStream;
    setLocalStreamState(nextStream);
    setCameraOff(false);

    if (pcRef.current && pcRef.current.signalingState !== 'closed') {
      const videoTransceiver = findTransceiverByKind(pcRef.current, 'video');
      let needsReneg = false;
      if (videoTransceiver) {
        if (videoTransceiver.direction === 'recvonly' || videoTransceiver.direction === 'inactive') {
          videoTransceiver.direction = 'sendrecv';
          needsReneg = true;
        }
        await videoTransceiver.sender.replaceTrack(track).catch(() => {});
      } else {
        pcRef.current.addTrack(track, nextStream);
        needsReneg = true;
      }
      if (needsReneg && callId) {
        await sendRenegotiationOffer(pcRef.current, callId);
      }
    }
  };

  const handleFlipCamera = async () => {
    if (!isVideo || cameraOff) return;
    const prevFacing = cameraFacing;
    const nextFacing = prevFacing === 'user' ? 'environment' : 'user';
    const baseStream = localStreamRef.current || new MediaStream();
    const existingTracks = baseStream.getVideoTracks();
    const prevDeviceId = existingTracks[0]?.getSettings?.().deviceId;

    // Release active hardware camera sensor BEFORE opening the opposite lens (required on Android/WebView)
    existingTracks.forEach((old) => {
      old.stop();
      baseStream.removeTrack(old);
    });
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = null;
    }
    await new Promise((r) => setTimeout(r, 180));

    let result = await acquireVideoTrackOnly(nextFacing, prevDeviceId);
    let resolvedFacing = result.actualFacing || nextFacing;

    if (!result.track) {
      // Recover previous camera so video call doesn't go black if target camera fails
      const recovery = await acquireVideoTrackOnly(prevFacing);
      if (recovery.track) {
        result = recovery;
        resolvedFacing = prevFacing;
      }
    }

    if (!result.track) {
      if (result.errorMessage) setMediaError(result.errorMessage);
      return;
    }

    baseStream.addTrack(result.track);
    const nextStream = new MediaStream(baseStream.getTracks());
    localStreamRef.current = nextStream;
    setLocalStreamState(nextStream);
    setCameraFacing(resolvedFacing);
    setMediaError(null);

    if (pcRef.current && pcRef.current.signalingState !== 'closed') {
      const videoTransceiver = findTransceiverByKind(pcRef.current, 'video');
      if (videoTransceiver) {
        await videoTransceiver.sender.replaceTrack(result.track).catch(() => {});
      }
    }
  };

  endCallHandlerRef.current = (status) => {
    void handleEndCall(status);
  };
  toggleMuteHandlerRef.current = () => {
    void toggleMute();
  };

  if (!call || !liveCall) return null;

  const peerName = isCaller ? liveCall.calleeDisplayName : liveCall.callerDisplayName;
  const peerPhoto = isCaller ? liveCall.calleePhotoURL : liveCall.callerPhotoURL;
  const peerUsername = isCaller ? liveCall.calleeUsername : liveCall.callerUsername;

  const formatDuration = (secs: number) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const mediaConnected =
    iceConnected || relayAudioReceiving || (allowRelayFallback && relayConnected);
  const showP2PRemoteVideo = Boolean(hasRemoteVideo && remoteVideoDecoded);
  const showRelayRemoteVideo = Boolean(!showP2PRemoteVideo && remoteRelayFrame);
  const showAnyRemoteVideo = showP2PRemoteVideo || showRelayRemoteVideo;

  if (isMinimized) {
    const statusLabel =
      liveCall.status === 'active'
        ? mediaConnected
          ? formatDuration(elapsedSec)
          : 'Connecting...'
        : liveCall.status === 'ringing'
        ? isCaller
          ? 'Ringing...'
          : 'Incoming...'
        : liveCall.status;

    const canPiP = isVideo && showP2PRemoteVideo && isPictureInPictureSupported();

    return (
      <>
        {/* Keep dedicated audio sink mounted continuously outside draggable card so call audio never drops while minimized */}
        <audio ref={remoteAudioRef} autoPlay playsInline className="sr-only" />

        <DraggableFloatingPiP
          storageKey="ethio_call_pip_pos"
          defaultBottom={84}
          defaultRight={12}
          zIndexClassName="z-[85]"
        >
          {isVideo ? (
            <div className="w-40 sm:w-44 rounded-2xl overflow-hidden bg-slate-950/95 backdrop-blur-md border border-[#7560DF]/75 shadow-2xl text-white flex flex-col">
              {/* Drag grip cue */}
              <div className="flex justify-center pt-1.5 pb-1 bg-slate-900/90">
                <span className="w-8 h-1 rounded-full bg-white/35" />
              </div>

              <div
                onClick={() => {
                  if (audioBlocked) unlockAudioPlayback();
                  setIsMinimized(false);
                }}
                className="relative h-44 bg-slate-900 flex items-center justify-center overflow-hidden"
              >
                <video
                  ref={remoteVideoRef}
                  autoPlay
                  playsInline
                  muted
                  onLoadedData={() => setRemoteVideoDecoded(true)}
                  onPlaying={() => setRemoteVideoDecoded(true)}
                  className={`w-full h-full object-cover pointer-events-none ${showP2PRemoteVideo ? '' : 'opacity-0'}`}
                />
                {showRelayRemoteVideo && remoteRelayFrame && (
                  <img
                    src={remoteRelayFrame}
                    alt={peerName}
                    draggable={false}
                    className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                  />
                )}
                {!showAnyRemoteVideo && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center p-2 text-center bg-slate-900 pointer-events-none">
                    <img
                      src={peerPhoto || `https://api.dicebear.com/7.x/bottts/svg?seed=${peerUsername}`}
                      alt={peerName}
                      draggable={false}
                      className="w-14 h-14 rounded-full object-cover ring-2 ring-[#7560DF] mb-1.5"
                    />
                    <span className="text-[11px] font-bold truncate max-w-full">{peerName}</span>
                  </div>
                )}

                <div className="absolute top-0 inset-x-0 px-2 py-1.5 bg-gradient-to-b from-black/80 to-transparent flex items-center justify-between gap-1 pointer-events-none">
                  <span className="flex items-center gap-1 text-[10px] font-bold truncate">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                    <span className="truncate">{peerName}</span>
                  </span>
                  <span className="text-[10px] font-mono text-[#B09EFC] shrink-0">{statusLabel}</span>
                </div>

                {audioBlocked && (
                  <button
                    type="button"
                    data-no-drag="true"
                    onClick={(e) => {
                      e.stopPropagation();
                      unlockAudioPlayback();
                    }}
                    className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded-full bg-emerald-500 text-slate-950 text-[10px] font-extrabold flex items-center gap-1"
                  >
                    <Volume2 className="w-3 h-3" />
                    <span>Sound</span>
                  </button>
                )}
              </div>

              <div className="px-1.5 py-1.5 bg-[#141028] border-t border-white/10 flex items-center justify-between gap-1">
                <button
                  type="button"
                  data-no-drag="true"
                  onClick={toggleMute}
                  className={`p-1.5 rounded-full transition-colors ${
                    micMuted ? 'bg-rose-500/30 text-rose-300' : 'bg-white/10 hover:bg-white/20 text-white'
                  }`}
                  title={micMuted ? 'Unmute' : 'Mute'}
                >
                  {micMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  data-no-drag="true"
                  onClick={handleToggleSpeakerBoost}
                  className={`px-1.5 py-1 rounded-full text-[10px] font-extrabold flex items-center gap-0.5 transition-colors ${
                    speakerBoost
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-white/10 hover:bg-white/20 text-white'
                  }`}
                  title={speakerBoost ? 'Speaker 2x ON' : 'Speaker 2x OFF'}
                >
                  {speakerBoost ? <Volume2 className="w-3 h-3" /> : <Volume1 className="w-3 h-3" />}
                  <span>2x</span>
                </button>
                {canPiP && (
                  <button
                    type="button"
                    data-no-drag="true"
                    onClick={handleTogglePiP}
                    className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white"
                    title="Picture-in-Picture"
                  >
                    <PictureInPicture2 className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  data-no-drag="true"
                  onClick={() => setIsMinimized(false)}
                  className="p-1.5 rounded-full bg-[#7560DF]/30 hover:bg-[#7560DF]/50 text-[#B09EFC]"
                  title="Expand Call"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  data-no-drag="true"
                  onClick={() => handleEndCall(!isCaller && liveCall.status === 'ringing' ? 'declined' : 'ended')}
                  className="p-1.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white"
                  title="End Call"
                >
                  <PhoneOff className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <div className="w-[min(21rem,calc(100vw-1rem))] rounded-2xl bg-[#16122e]/95 backdrop-blur-md border border-[#7560DF]/65 shadow-2xl px-3 pt-1.5 pb-2.5 text-white">
              {/* Drag grip cue */}
              <div className="flex justify-center mb-1.5">
                <span className="w-8 h-1 rounded-full bg-white/30" />
              </div>
              <div className="flex items-center justify-between gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    if (audioBlocked) unlockAudioPlayback();
                    setIsMinimized(false);
                  }}
                  className="flex items-center gap-2.5 min-w-0 flex-1 text-left"
                >
                  <div className="relative shrink-0">
                    <img
                      src={peerPhoto || `https://api.dicebear.com/7.x/bottts/svg?seed=${peerUsername}`}
                      alt={peerName}
                      draggable={false}
                      className="w-10 h-10 rounded-full object-cover ring-2 ring-emerald-400 pointer-events-none"
                    />
                    <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-400 border-2 border-[#16122e] animate-pulse" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold truncate">{peerName}</p>
                    <p className="text-[11px] font-mono text-[#B09EFC] truncate">
                      {audioBlocked ? 'Tap to enable audio' : `${statusLabel} · Audio Call`}
                    </p>
                  </div>
                </button>

                <div className="flex items-center gap-1.5 shrink-0">
                  {!isCaller && liveCall.status === 'ringing' ? (
                    <button
                      type="button"
                      data-no-drag="true"
                      onClick={handleAcceptCall}
                      className="p-2 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white"
                      title="Accept"
                    >
                      <Phone className="w-4 h-4" />
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        data-no-drag="true"
                        onClick={toggleMute}
                        className={`p-2 rounded-full transition-colors ${
                          micMuted ? 'bg-rose-500/30 text-rose-300' : 'bg-white/10 hover:bg-white/20 text-white'
                        }`}
                        title={micMuted ? 'Unmute' : 'Mute'}
                      >
                        {micMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                      </button>
                      <button
                        type="button"
                        data-no-drag="true"
                        onClick={handleToggleSpeakerBoost}
                        className={`px-2 py-1.5 rounded-full text-[11px] font-extrabold flex items-center gap-1 transition-colors ${
                          speakerBoost
                            ? 'bg-emerald-500 text-slate-950'
                            : 'bg-white/10 hover:bg-white/20 text-white'
                        }`}
                        title={speakerBoost ? 'Speaker 2x ON' : 'Speaker 2x OFF'}
                      >
                        {speakerBoost ? <Volume2 className="w-3.5 h-3.5" /> : <Volume1 className="w-3.5 h-3.5" />}
                        <span>2x</span>
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    data-no-drag="true"
                    onClick={() => setIsMinimized(false)}
                    className="p-2 rounded-full bg-[#7560DF]/30 hover:bg-[#7560DF]/50 text-[#B09EFC]"
                    title="Expand Call"
                  >
                    <Maximize2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    data-no-drag="true"
                    onClick={() => handleEndCall(!isCaller && liveCall.status === 'ringing' ? 'declined' : 'ended')}
                    className="p-2 rounded-full bg-rose-600 hover:bg-rose-700 text-white"
                    title="End Call"
                  >
                    <PhoneOff className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </DraggableFloatingPiP>
      </>
    );
  }

  return (
    <div
      onClick={audioBlocked ? unlockAudioPlayback : undefined}
      className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-md flex flex-col items-center justify-between p-6 text-white animate-in fade-in duration-200"
    >
      {/* Dedicated audio sink using sr-only (not display:none) so mobile Chrome/WebView plays audio reliably */}
      <audio ref={remoteAudioRef} autoPlay playsInline className="sr-only" />

      {/* Top Info */}
      <div className="w-full max-w-md flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#B09EFC]">
          {isVideo ? <Video className="w-4 h-4" /> : <Phone className="w-4 h-4" />}
          <span>{isVideo ? 'Video Call' : 'Audio Call'}</span>
          {liveCall.status === 'active' && (
            <span className="ml-1 font-mono text-white/80">
              {mediaConnected ? formatDuration(elapsedSec) : 'Connecting...'}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {isVideo && showP2PRemoteVideo && isPictureInPictureSupported() && (
            <button
              type="button"
              onClick={handleTogglePiP}
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white"
              title="Picture-in-Picture (Float over other apps)"
              aria-label="Picture-in-Picture"
            >
              <PictureInPicture2 className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsMinimized(true)}
            className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white"
            title="Minimize"
            aria-label="Minimize call"
          >
            <Minimize2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleEndCall(!isCaller && liveCall.status === 'ringing' ? 'declined' : 'ended')}
            className="p-2 rounded-full bg-white/10 hover:bg-rose-600/80"
            title="End Call"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Tap to enable sound banner if mobile browser blocked async audio autoplay */}
      {audioBlocked && (
        <button
          type="button"
          onClick={unlockAudioPlayback}
          className="mt-2 px-4 py-2 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs inline-flex items-center gap-2 shadow-lg animate-bounce"
        >
          <Volume2 className="w-4 h-4" />
          <span>Tap to Hear Sound</span>
        </button>
      )}

      {/* Center Video or Avatar Stage */}
      <div className="flex-1 w-full max-w-md flex flex-col items-center justify-center relative my-4">
        {isVideo ? (
          <div className="relative w-full h-full max-h-[540px] rounded-3xl overflow-hidden bg-slate-900 border border-white/10 flex items-center justify-center">
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              muted
              onLoadedData={() => setRemoteVideoDecoded(true)}
              onPlaying={() => setRemoteVideoDecoded(true)}
              className={`w-full h-full object-cover ${showP2PRemoteVideo ? '' : 'opacity-0'}`}
            />

            {showRelayRemoteVideo && remoteRelayFrame && (
              <img
                src={remoteRelayFrame}
                alt={peerName}
                className="absolute inset-0 w-full h-full object-cover"
              />
            )}

            {liveCall.status === 'active' && !showAnyRemoteVideo && (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-4 pointer-events-none">
                <img
                  src={peerPhoto || `https://api.dicebear.com/7.x/bottts/svg?seed=${peerUsername}`}
                  alt={peerName}
                  className="w-24 h-24 rounded-full object-cover ring-4 ring-[#7560DF] mb-3"
                />
                <h3 className="text-lg font-extrabold">{peerName}</h3>
                <p className="text-xs text-white/60 mt-1">
                  {mediaConnected ? 'Camera off' : 'Connecting video...'}
                </p>
              </div>
            )}

            {/* Local PiP Video */}
            <div className="absolute bottom-3 right-3 w-28 h-36 rounded-2xl overflow-hidden border-2 border-[#7560DF] shadow-xl bg-black flex items-center justify-center">
              <video
                ref={localVideoRef}
                autoPlay
                muted
                playsInline
                className={`w-full h-full object-cover ${
                  cameraFacing === 'user' ? '-scale-x-100' : ''
                } ${cameraOff ? 'hidden' : ''}`}
              />
              {cameraOff && (
                <div className="flex flex-col items-center justify-center gap-1 text-white/70 p-2 text-center">
                  <VideoOff className="w-6 h-6 text-rose-400" />
                  <span className="text-[10px] font-bold">Cam Off</span>
                </div>
              )}
            </div>

            {liveCall.status !== 'active' && (
              <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center text-center p-4">
                <img
                  src={peerPhoto || `https://api.dicebear.com/7.x/bottts/svg?seed=${peerUsername}`}
                  alt={peerName}
                  className="w-24 h-24 rounded-full object-cover ring-4 ring-[#7560DF] mb-3 animate-pulse"
                />
                <h3 className="text-xl font-extrabold">{peerName}</h3>
                <p className="text-xs text-white/70 mt-1">
                  {liveCall.status === 'ringing'
                    ? isCaller
                      ? 'Ringing...'
                      : 'Incoming Video Call...'
                    : liveCall.status}
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center text-center space-y-3">
            <div className="relative">
              <img
                src={peerPhoto || `https://api.dicebear.com/7.x/bottts/svg?seed=${peerUsername}`}
                alt={peerName}
                className={`w-28 h-28 rounded-full object-cover ring-4 ring-[#7560DF] ${
                  liveCall.status === 'ringing' ? 'animate-pulse' : ''
                }`}
              />
            </div>
            <h3 className="text-2xl font-extrabold">{peerName}</h3>
            <p className="text-xs text-[#B09EFC]">@{peerUsername}</p>
            <p className="text-sm font-mono text-white/80">
              {liveCall.status === 'active'
                ? mediaConnected
                  ? formatDuration(elapsedSec)
                  : 'Connecting audio...'
                : liveCall.status === 'ringing'
                ? isCaller
                  ? 'Calling...'
                  : 'Incoming Audio Call...'
                : liveCall.status}
            </p>
          </div>
        )}

        {mediaError && (
          <div className="mt-3 px-4 py-2.5 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-100 text-xs text-center max-w-sm space-y-2">
            <div className="flex items-center justify-center gap-1.5 font-semibold">
              <ShieldAlert className="w-4 h-4 text-amber-300 shrink-0" />
              <span>{mediaError}</span>
            </div>
            <button
              type="button"
              onClick={handleRetryMedia}
              disabled={retryingMedia}
              className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-[11px] inline-flex items-center gap-1.5 transition-colors disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${retryingMedia ? 'animate-spin' : ''}`} />
              <span>{retryingMedia ? 'Checking...' : 'Allow Camera & Mic / Retry'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="flex items-center justify-center gap-4 pb-4">
        {!isCaller && liveCall.status === 'ringing' ? (
          <>
            <button
              type="button"
              onClick={() => handleEndCall('declined')}
              className="p-4 rounded-full bg-rose-600 hover:bg-rose-700 text-white shadow-lg"
              title="Decline"
            >
              <PhoneOff className="w-6 h-6" />
            </button>
            <button
              type="button"
              onClick={handleAcceptCall}
              className="p-4 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white shadow-lg animate-bounce"
              title="Accept"
            >
              {isVideo ? <Video className="w-6 h-6" /> : <Phone className="w-6 h-6" />}
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={toggleMute}
              className={`p-4 rounded-full transition-colors ${
                micMuted ? 'bg-rose-500/30 text-rose-300' : 'bg-white/15 hover:bg-white/25'
              }`}
              title={micMuted ? 'Unmute' : 'Mute'}
            >
              {micMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>

            <button
              type="button"
              onClick={handleToggleSpeakerBoost}
              className={`px-4 py-3.5 rounded-full font-extrabold text-xs flex items-center gap-1.5 transition-all shadow-md ${
                speakerBoost
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 ring-2 ring-emerald-300/60'
                  : 'bg-white/15 hover:bg-white/25 text-white'
              }`}
              title={speakerBoost ? 'Speaker 2x Boost ON' : 'Turn On Speaker 2x Boost'}
            >
              {speakerBoost ? <Volume2 className="w-5 h-5" /> : <Volume1 className="w-5 h-5" />}
              <span>{speakerBoost ? '2x' : 'Speaker'}</span>
            </button>

            {isVideo && (
              <button
                type="button"
                onClick={toggleCam}
                className={`p-4 rounded-full transition-colors ${
                  cameraOff ? 'bg-rose-500/30 text-rose-300' : 'bg-[#7560DF] hover:bg-[#624ec7]'
                }`}
                title={cameraOff ? 'Camera On' : 'Camera Off'}
              >
                {cameraOff ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
              </button>
            )}

            {isVideo && !cameraOff && (
              <button
                type="button"
                onClick={handleFlipCamera}
                className="p-4 rounded-full bg-white/15 hover:bg-white/25 transition-colors"
                title="Switch Camera"
              >
                <RefreshCw className="w-5 h-5" />
              </button>
            )}

            <button
              type="button"
              onClick={() => handleEndCall('ended')}
              className="p-4 rounded-full bg-rose-600 hover:bg-rose-700 text-white shadow-lg"
              title="End Call"
            >
              <PhoneOff className="w-6 h-6" />
            </button>
          </>
        )}
      </div>
    </div>
  );
};
