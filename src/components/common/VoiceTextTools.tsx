import React, { useEffect, useRef, useState } from 'react';
import {
  Sparkles,
  Sticker,
  Mic,
  Square,
  Volume2,
  FileText,
  Palette,
  Lock,
  Loader2,
  Send,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { auth } from '../../lib/firebase';
import {
  getCachedVerifiedProofToken,
  refreshVerifiedProofToken,
} from '../../lib/subscriptionHelpers';
import {
  buildPremiumEmojiToken,
  buildStickerToken,
  EMOJI_CATEGORIES,
  EmojiCategoryId,
  insertTokenAtCursor,
  STICKER_CATEGORIES,
  StickerCategoryId,
  stripTokensForSpeech,
  VERIFIED_PREMIUM_EMOJIS,
  VERIFIED_STICKER_PACK,
} from '../../lib/premiumEmojisAndStickers';
import { VERIFIED_NAME_COLORS } from '../../lib/verifiedNameColors';
import { PremiumEmojiInline, PremiumStickerCard } from './PremiumRichText';
import { AppLanguage } from '../../types';
import { TRANSLATIONS } from '../../lib/i18n';
import { useLanguage } from '../../context/LanguageContext';

const TTS_CACHE_MAX = 40;
const ttsBlobCache = new Map<string, { blob: Blob; url: string }>();

function base64ToBlob(b64: string, mimeType: string): Blob {
  const bin = atob(b64);
  const len = bin.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const res = typeof reader.result === 'string' ? reader.result : '';
      const idx = res.indexOf(',');
      resolve(idx >= 0 ? res.slice(idx + 1) : res);
    };
    reader.onerror = () => reject(new Error('Failed to read audio data.'));
    reader.readAsDataURL(blob);
  });
}

const STT_LANG_STORAGE_KEY = 'ethiochat_stt_lang';
const STT_LANG_EVENT = 'ethiochat:stt-lang';

export const SPEECH_LANGUAGE_OPTIONS: Array<{ code: string; label: string }> = [
  { code: 'auto', label: 'Auto (All)' },
  { code: 'om', label: 'Afaan Oromo' },
  { code: 'am', label: 'አማርኛ' },
  { code: 'en', label: 'English' },
  { code: 'ar', label: 'العربية' },
  { code: 'so', label: 'Soomaali' },
  { code: 'ti', label: 'ትግርኛ' },
  { code: 'sw', label: 'Kiswahili' },
  { code: 'fr', label: 'Français' },
  { code: 'es', label: 'Español' },
  { code: 'de', label: 'Deutsch' },
  { code: 'tr', label: 'Türkçe' },
  { code: 'hi', label: 'हिंदी' },
  { code: 'zh', label: '中文' },
];

function readStoredSpeechLang(): string {
  try {
    return localStorage.getItem(STT_LANG_STORAGE_KEY) || 'auto';
  } catch {
    return 'auto';
  }
}

function saveStoredSpeechLang(lang: string) {
  try {
    localStorage.setItem(STT_LANG_STORAGE_KEY, lang);
    window.dispatchEvent(new CustomEvent(STT_LANG_EVENT, { detail: lang }));
  } catch {
    // ignore storage failures
  }
}

export async function transcribeAudioWithVerifiedGemini(
  source: Blob | string,
  idToken: string,
  speechLanguage = 'auto'
): Promise<string> {
  let blob: Blob;
  if (typeof source === 'string') {
    const resp = await fetch(source);
    if (!resp.ok) throw new Error('Unable to load audio for transcription.');
    blob = await resp.blob();
  } else {
    blob = source;
  }

  const audioBase64 = await blobToBase64(blob);
  const mimeType = blob.type || 'audio/webm';
  const activeUid = auth.currentUser?.uid;
  let proofToken = getCachedVerifiedProofToken(activeUid);

  const sendRequest = (proof: string) =>
    fetch('/api/ai/transcribe', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
        ...(proof ? { 'X-Verified-Proof': proof } : {}),
      },
      body: JSON.stringify({ audioBase64, mimeType, speechLanguage }),
    });

  let res = await sendRequest(proofToken);
  if ((res.status === 429 || res.status === 403) && activeUid) {
    const refreshed = await refreshVerifiedProofToken(activeUid);
    if (refreshed && refreshed !== proofToken) {
      proofToken = refreshed;
      res = await sendRequest(proofToken);
    }
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data?.error || 'Voice to text failed.') as Error & {
      status?: number;
      code?: string;
    };
    err.status = res.status;
    err.code = data?.code;
    throw err;
  }
  return String(data?.text || '').trim();
}

function getTtsCacheKey(cleanText: string): string {
  return `${cleanText.length}:${cleanText.slice(0, 200)}:${cleanText.slice(-200)}`;
}

function base64ToUint8Array(b64: string): Uint8Array {
  const bin = atob(b64);
  const len = bin.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

function buildWavBlobFromPcmChunks(chunks: Uint8Array[], sampleRate = 24000): Blob {
  let totalBytes = 0;
  for (const ch of chunks) totalBytes += ch.byteLength;
  const wav = new Uint8Array(44 + totalBytes);
  const view = new DataView(wav.buffer);
  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + totalBytes, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, totalBytes, true);
  let pos = 44;
  for (const ch of chunks) {
    wav.set(ch, pos);
    pos += ch.byteLength;
  }
  return new Blob([wav], { type: 'audio/wav' });
}

function cacheTtsEntry(cacheKey: string, blob: Blob): { blob: Blob; url: string } {
  const url = URL.createObjectURL(blob);
  if (ttsBlobCache.size >= TTS_CACHE_MAX) {
    const oldestKey = ttsBlobCache.keys().next().value;
    if (oldestKey) {
      const old = ttsBlobCache.get(oldestKey);
      if (old) URL.revokeObjectURL(old.url);
      ttsBlobCache.delete(oldestKey);
    }
  }
  const entry = { blob, url };
  ttsBlobCache.set(cacheKey, entry);
  return entry;
}

export async function synthesizeSpeechWithVerifiedGemini(
  rawText: string,
  idToken: string
): Promise<{ blob: Blob; url: string }> {
  const cleanText = stripTokensForSpeech(rawText);
  if (!cleanText) {
    throw new Error('No readable text to convert into voice.');
  }

  const cacheKey = getTtsCacheKey(cleanText);
  const cached = ttsBlobCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const activeUid = auth.currentUser?.uid;
  let proofToken = getCachedVerifiedProofToken(activeUid);
  const sendRequest = (proof: string) =>
    fetch('/api/ai/tts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
        ...(proof ? { 'X-Verified-Proof': proof } : {}),
      },
      body: JSON.stringify({ text: cleanText }),
    });

  let res = await sendRequest(proofToken);
  if ((res.status === 429 || res.status === 403) && activeUid) {
    const refreshed = await refreshVerifiedProofToken(activeUid);
    if (refreshed && refreshed !== proofToken) {
      proofToken = refreshed;
      res = await sendRequest(proofToken);
    }
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.audioBase64) {
    const err = new Error(data?.error || 'Text to voice failed.') as Error & {
      status?: number;
      code?: string;
    };
    err.status = res.status;
    err.code = data?.code;
    throw err;
  }

  const blob = base64ToBlob(String(data.audioBase64), String(data.mimeType || 'audio/wav'));
  return cacheTtsEntry(cacheKey, blob);
}

export interface StreamingTtsController {
  stop: () => void;
  promise: Promise<{ blob: Blob; url: string; cached: boolean }>;
}

export function startStreamingSpeechWithVerifiedGemini(
  rawText: string,
  getToken: (forceRefresh?: boolean) => Promise<string | null>,
  callbacks?: {
    onPlaybackStart?: () => void;
    onPlaybackEnd?: () => void;
  }
): StreamingTtsController {
  const cleanText = stripTokensForSpeech(rawText);
  const abortController = new AbortController();
  const AudioCtx =
    typeof window !== 'undefined'
      ? (window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext)
      : undefined;
  let audioCtx: AudioContext | null = null;
  let stopped = false;

  if (AudioCtx) {
    try {
      audioCtx = new AudioCtx({ sampleRate: 24000 });
    } catch {
      try {
        audioCtx = new AudioCtx();
      } catch {
        audioCtx = null;
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      void audioCtx.resume().catch(() => {});
    }
  }

  const stop = () => {
    if (stopped) return;
    stopped = true;
    abortController.abort();
    if (audioCtx) {
      try {
        void audioCtx.close();
      } catch {}
      audioCtx = null;
    }
    callbacks?.onPlaybackEnd?.();
  };

  const promise = (async () => {
    if (!cleanText) {
      stop();
      throw new Error('No readable text to convert into voice.');
    }

    const cacheKey = getTtsCacheKey(cleanText);
    const cached = ttsBlobCache.get(cacheKey);
    if (cached) {
      if (audioCtx) {
        try {
          void audioCtx.close();
        } catch {}
        audioCtx = null;
      }
      return { ...cached, cached: true };
    }

    let idToken = await getToken(false);
    if (!idToken) {
      idToken = await getToken(true);
    }
    if (!idToken) {
      const err = new Error('Please sign in once to refresh your session.') as Error & { status?: number };
      err.status = 401;
      throw err;
    }

    const activeUid = auth.currentUser?.uid;
    let proofToken = getCachedVerifiedProofToken(activeUid);

    const doTtsStreamFetch = (tok: string, proof: string) =>
      fetch('/api/ai/tts-stream', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tok}`,
          ...(proof ? { 'X-Verified-Proof': proof } : {}),
        },
        body: JSON.stringify({ text: cleanText }),
        signal: abortController.signal,
      });

    let res = await doTtsStreamFetch(idToken, proofToken);

    if (res.status === 401) {
      const freshToken = await getToken(true);
      if (freshToken && freshToken !== idToken) {
        idToken = freshToken;
        res = await doTtsStreamFetch(freshToken, proofToken);
      }
    }

    if ((res.status === 429 || res.status === 403) && activeUid) {
      const refreshedProof = await refreshVerifiedProofToken(activeUid);
      if (refreshedProof && refreshedProof !== proofToken) {
        proofToken = refreshedProof;
        res = await doTtsStreamFetch(idToken, proofToken);
      }
    }

    if (!res.ok || !res.body) {
      const errData = await res.json().catch(() => ({}));
      const err = new Error(errData?.error || 'Text to voice failed.') as Error & {
        status?: number;
        code?: string;
      };
      err.status = res.status;
      err.code = errData?.code;
      throw err;
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let lineBuffer = '';
    const pcmChunks: Uint8Array[] = [];
    let sampleRate = 24000;
    let nextStartTime = audioCtx ? audioCtx.currentTime + 0.04 : 0;
    let startedPlayback = false;
    let remainderByte: number | null = null;

    const schedulePcm = (bytes: Uint8Array) => {
      if (!audioCtx || stopped || bytes.byteLength === 0) return;
      if (audioCtx.state === 'suspended') {
        void audioCtx.resume().catch(() => {});
      }
      let aligned = bytes;
      if (remainderByte !== null) {
        const merged = new Uint8Array(bytes.byteLength + 1);
        merged[0] = remainderByte;
        merged.set(bytes, 1);
        aligned = merged;
        remainderByte = null;
      }
      if (aligned.byteLength % 2 === 1) {
        remainderByte = aligned[aligned.byteLength - 1];
        aligned = aligned.subarray(0, aligned.byteLength - 1);
      }
      if (aligned.byteLength < 2) return;

      const samples = aligned.byteLength / 2;
      const view = new DataView(aligned.buffer, aligned.byteOffset, aligned.byteLength);
      const floatData = new Float32Array(samples);
      for (let i = 0; i < samples; i++) {
        floatData[i] = view.getInt16(i * 2, true) / 32768;
      }

      const audioBuffer = audioCtx.createBuffer(1, samples, sampleRate);
      audioBuffer.copyToChannel(floatData, 0);
      const src = audioCtx.createBufferSource();
      src.buffer = audioBuffer;
      src.connect(audioCtx.destination);

      const now = audioCtx.currentTime;
      if (nextStartTime < now + 0.02) {
        nextStartTime = now + 0.02;
      }
      src.start(nextStartTime);
      nextStartTime += audioBuffer.duration;

      if (!startedPlayback) {
        startedPlayback = true;
        callbacks?.onPlaybackStart?.();
      }
    };

    const handleLine = (line: string) => {
      const trimmed = line.trim();
      if (!trimmed) return;
      let parsed: any;
      try {
        parsed = JSON.parse(trimmed);
      } catch {
        return;
      }
      if (parsed.type === 'meta' && typeof parsed.sampleRate === 'number') {
        sampleRate = parsed.sampleRate;
      } else if (parsed.type === 'pcm' && typeof parsed.data === 'string') {
        const bytes = base64ToUint8Array(parsed.data);
        if (bytes.byteLength > 0) {
          pcmChunks.push(bytes);
          schedulePcm(bytes);
        }
      } else if (parsed.type === 'error') {
        throw new Error(parsed.error || 'Text to voice failed.');
      }
    };

    let streamErr: unknown = null;
    try {
      while (!stopped) {
        const { value, done } = await reader.read();
        if (done) break;
        lineBuffer += decoder.decode(value, { stream: true });
        const lines = lineBuffer.split('\n');
        lineBuffer = lines.pop() || '';
        for (const l of lines) {
          handleLine(l);
        }
      }
      if (lineBuffer.trim()) {
        handleLine(lineBuffer);
      }
    } catch (err) {
      streamErr = err;
    }

    if (stopped) {
      const abortErr = new Error('Aborted');
      abortErr.name = 'AbortError';
      throw abortErr;
    }

    // Automatic fallback to unary /api/ai/tts if streaming yielded no PCM chunks
    if (pcmChunks.length === 0) {
      try {
        const fallback = await synthesizeSpeechWithVerifiedGemini(cleanText, idToken);
        if (audioCtx) {
          try {
            void audioCtx.close();
          } catch {}
          audioCtx = null;
        }
        callbacks?.onPlaybackEnd?.();
        return { ...fallback, cached: true };
      } catch (fallbackErr) {
        throw fallbackErr || streamErr || new Error('Speech synthesis produced no audio output.');
      }
    }

    const blob = buildWavBlobFromPcmChunks(pcmChunks, sampleRate);
    const entry = cacheTtsEntry(cacheKey, blob);

    if (audioCtx && !stopped && startedPlayback) {
      const remainingMs = Math.max(0, (nextStartTime - audioCtx.currentTime) * 1000);
      setTimeout(() => {
        if (!stopped) {
          if (audioCtx) {
            try {
              void audioCtx.close();
            } catch {}
            audioCtx = null;
          }
          callbacks?.onPlaybackEnd?.();
        }
      }, remainingMs + 120);
    } else {
      if (audioCtx) {
        try {
          void audioCtx.close();
        } catch {}
        audioCtx = null;
      }
      callbacks?.onPlaybackEnd?.();
    }

    return { ...entry, cached: !startedPlayback };
  })();

  promise.catch(() => {
    if (!stopped) {
      if (audioCtx) {
        try {
          void audioCtx.close();
        } catch {}
        audioCtx = null;
      }
      callbacks?.onPlaybackEnd?.();
    }
  });

  return { stop, promise };
}

interface PremiumComposerToolsProps {
  text: string;
  onChangeText: (nextText: string) => void;
  inputRef?: React.RefObject<HTMLTextAreaElement | HTMLInputElement | null>;
  onSendSticker?: (stickerToken: string) => Promise<void> | void;
  onSendGeneratedVoice?: (audioBlob: Blob, durationSec: number, sourceText: string) => Promise<void> | void;
  showColorPicker?: boolean;
  selectedTextColor?: string;
  onSelectTextColor?: (colorId: string) => void;
  language?: AppLanguage;
  onRequireVerified?: () => void;
  compact?: boolean;
}

export const PremiumComposerTools: React.FC<PremiumComposerToolsProps> = ({
  text,
  onChangeText,
  inputRef,
  onSendSticker,
  onSendGeneratedVoice,
  showColorPicker = false,
  selectedTextColor = 'default',
  onSelectTextColor,
  language = 'en',
  onRequireVerified,
  compact = false,
}) => {
  const { currentUser, userProfile, isUserGoldVerified, getValidIdToken, promptSessionRefresh } = useAuth();
  const { language: ctxLanguage } = useLanguage();
  const effectiveLang = language !== 'en' ? language : ctxLanguage;
  const isVerified = isUserGoldVerified(currentUser?.uid || userProfile?.userId);
  const t = TRANSLATIONS[effectiveLang] || TRANSLATIONS.en;

  const [activeDrawer, setActiveDrawer] = useState<'none' | 'emojis' | 'stickers' | 'colors'>('none');
  const [emojiCategory, setEmojiCategory] = useState<EmojiCategoryId>('all');
  const [stickerCategory, setStickerCategory] = useState<StickerCategoryId>('vip');
  const [isDictating, setIsDictating] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const [isPlayingStream, setIsPlayingStream] = useState(false);
  const [generatedAudio, setGeneratedAudio] = useState<{ blob: Blob; url: string; sourceText: string; autoPlay?: boolean } | null>(null);
  const [toolError, setToolError] = useState('');
  const [needsSessionRefresh, setNeedsSessionRefresh] = useState(false);
  const [speechLanguage, setSpeechLanguage] = useState<string>(readStoredSpeechLang);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const speechLangRef = useRef<string>(speechLanguage);
  const ttsStreamCtrlRef = useRef<StreamingTtsController | null>(null);

  useEffect(() => {
    speechLangRef.current = speechLanguage;
  }, [speechLanguage]);

  useEffect(() => {
    const onLangChanged = (ev: Event) => {
      const next = (ev as CustomEvent<string>).detail;
      if (typeof next === 'string') setSpeechLanguage(next);
    };
    window.addEventListener(STT_LANG_EVENT, onLangChanged);
    return () => {
      window.removeEventListener(STT_LANG_EVENT, onLangChanged);
      ttsStreamCtrlRef.current?.stop();
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((tr) => tr.stop());
      }
    };
  }, []);

  const handleLockedClick = () => {
    setNeedsSessionRefresh(false);
    setToolError(t.verifiedOnlyFeatureNotice || 'Verified Premium subscription required.');
    onRequireVerified?.();
  };

  const toggleDrawer = (drawer: 'emojis' | 'stickers' | 'colors') => {
    if (!isVerified) {
      handleLockedClick();
      return;
    }
    setToolError('');
    setNeedsSessionRefresh(false);
    setActiveDrawer((prev) => (prev === drawer ? 'none' : drawer));
  };

  const handleInsertEmoji = (emojiId: string) => {
    if (!isVerified) {
      handleLockedClick();
      return;
    }
    const token = buildPremiumEmojiToken(emojiId);
    const el = inputRef?.current || null;
    const { nextValue, nextCursor } = insertTokenAtCursor(el, text, token);
    onChangeText(nextValue);
    setTimeout(() => {
      if (el) {
        el.focus();
        try {
          el.setSelectionRange(nextCursor, nextCursor);
        } catch {
          // ignore selection error on unsupported inputs
        }
      }
    }, 0);
  };

  const handlePickSticker = async (stickerId: string) => {
    if (!isVerified) {
      handleLockedClick();
      return;
    }
    const token = buildStickerToken(stickerId);
    if (onSendSticker) {
      setActiveDrawer('none');
      await onSendSticker(token);
      return;
    }
    const el = inputRef?.current || null;
    const spacer = text && !text.endsWith(' ') && !text.endsWith('\n') ? ' ' : '';
    const { nextValue, nextCursor } = insertTokenAtCursor(el, text, `${spacer}${token} `);
    onChangeText(nextValue);
    setActiveDrawer('none');
    setTimeout(() => {
      if (el) {
        el.focus();
        try {
          el.setSelectionRange(nextCursor, nextCursor);
        } catch {}
      }
    }, 0);
  };

  const handleVoiceToTextToggle = async () => {
    if (!isVerified || !currentUser) {
      handleLockedClick();
      return;
    }
    setToolError('');
    setNeedsSessionRefresh(false);

    if (isDictating) {
      mediaRecorderRef.current?.stop();
      setIsDictating(false);
      return;
    }

    const preflightToken = await getValidIdToken();
    if (!preflightToken) {
      setNeedsSessionRefresh(true);
      setToolError('Please sign in once to refresh your session for Voice → Text.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((tr) => tr.stop());
        streamRef.current = null;
        const audioBlob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (audioBlob.size < 200) {
          setToolError('No audio captured. Speak clearly and try again.');
          return;
        }
        setIsTranscribing(true);
        try {
          const idToken = await getValidIdToken(true);
          if (!idToken) {
            setNeedsSessionRefresh(true);
            throw new Error('Please sign in once to refresh your session for Voice → Text.');
          }
          const transcript = await transcribeAudioWithVerifiedGemini(
            audioBlob,
            idToken,
            speechLangRef.current
          );
          if (transcript) {
            const el = inputRef?.current || null;
            const prefix = text && !text.endsWith(' ') && !text.endsWith('\n') ? ' ' : '';
            const { nextValue, nextCursor } = insertTokenAtCursor(el, text, `${prefix}${transcript}`);
            onChangeText(nextValue);
            setTimeout(() => {
              if (el) {
                el.focus();
                try {
                  el.setSelectionRange(nextCursor, nextCursor);
                } catch {}
              }
            }, 0);
          } else {
            setToolError('No speech detected. Please speak clearly and try again.');
          }
        } catch (err: any) {
          if (err?.status === 401) {
            setNeedsSessionRefresh(true);
          }
          setToolError(err?.message || 'Could not convert voice to text.');
        } finally {
          setIsTranscribing(false);
        }
      };

      recorder.start(250);
      setIsDictating(true);
    } catch {
      setToolError('Microphone permission required for Voice to Text.');
    }
  };

  const handleTextToVoice = async () => {
    if (!isVerified || !currentUser) {
      handleLockedClick();
      return;
    }
    if (isSynthesizing || isPlayingStream) {
      ttsStreamCtrlRef.current?.stop();
      ttsStreamCtrlRef.current = null;
      setIsSynthesizing(false);
      setIsPlayingStream(false);
      return;
    }
    if (!stripTokensForSpeech(text)) {
      setNeedsSessionRefresh(false);
      setToolError(t.typeTextFirstForVoice || 'Write text first to convert to voice.');
      return;
    }
    setToolError('');
    setNeedsSessionRefresh(false);
    setGeneratedAudio(null);
    setIsSynthesizing(true);
    try {
      const ctrl = startStreamingSpeechWithVerifiedGemini(
        text,
        (force) => getValidIdToken(Boolean(force)),
        {
          onPlaybackStart: () => {
            setIsSynthesizing(false);
            setIsPlayingStream(true);
          },
          onPlaybackEnd: () => {
            setIsPlayingStream(false);
          },
        }
      );
      ttsStreamCtrlRef.current = ctrl;
      const result = await ctrl.promise;
      setGeneratedAudio({
        blob: result.blob,
        url: result.url,
        sourceText: text,
        autoPlay: result.cached,
      });
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      if (err?.status === 401) {
        setNeedsSessionRefresh(true);
      }
      setToolError(err?.message || 'Text to voice conversion failed.');
    } finally {
      setIsSynthesizing(false);
    }
  };

  const handleSendVoiceClip = async () => {
    if (!generatedAudio || !onSendGeneratedVoice) return;
    const estDuration = Math.max(2, Math.min(180, Math.round(generatedAudio.sourceText.split(/\s+/).length * 0.45)));
    await onSendGeneratedVoice(generatedAudio.blob, estDuration, generatedAudio.sourceText);
    setGeneratedAudio(null);
  };

  const filteredEmojis =
    emojiCategory === 'all'
      ? VERIFIED_PREMIUM_EMOJIS
      : VERIFIED_PREMIUM_EMOJIS.filter((item) => item.category === emojiCategory);
  const filteredStickers = VERIFIED_STICKER_PACK.filter((s) => s.category === stickerCategory);

  return (
    <div className="space-y-2">
      <div className={`flex flex-wrap items-center gap-1.5 ${compact ? 'text-[11px]' : 'text-xs'}`}>
        {/* Premium Inline Emojis & World Flags */}
        <button
          type="button"
          onClick={() => toggleDrawer('emojis')}
          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl font-bold border transition ${
            activeDrawer === 'emojis'
              ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
              : isVerified
              ? 'bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/50 hover:bg-amber-100'
              : 'bg-slate-100 dark:bg-slate-800/70 text-slate-400 border-slate-200 dark:border-slate-700'
          }`}
          title={t.premiumEmojisLabel || 'Premium Emojis & Flags'}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>{t.premiumEmojisShort || 'Emojis'}</span>
          {!isVerified && <Lock className="w-3 h-3" />}
        </button>

        {/* Rich Stickers */}
        <button
          type="button"
          onClick={() => toggleDrawer('stickers')}
          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl font-bold border transition ${
            activeDrawer === 'stickers'
              ? 'bg-[#7560DF] text-white border-[#7560DF] shadow-sm'
              : isVerified
              ? 'bg-[#F1EDFE] dark:bg-[#231c44] text-[#7560DF] dark:text-[#B09EFC] border-[#7560DF]/25 hover:bg-[#e5ddfd]'
              : 'bg-slate-100 dark:bg-slate-800/70 text-slate-400 border-slate-200 dark:border-slate-700'
          }`}
          title={t.stickersLabel || 'Stickers'}
        >
          <Sticker className="w-3.5 h-3.5" />
          <span>{t.stickersLabel || 'Stickers'}</span>
          {!isVerified && <Lock className="w-3 h-3" />}
        </button>

        {/* Voice -> Text + Language Selector */}
        <div className="inline-flex items-center">
          <button
            type="button"
            onClick={handleVoiceToTextToggle}
            disabled={isTranscribing}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 font-bold border transition ${
              isVerified ? 'rounded-l-xl border-r-0' : 'rounded-xl'
            } ${
              isDictating
                ? 'bg-rose-600 text-white border-rose-600 animate-pulse'
                : isVerified
                ? 'bg-sky-50 dark:bg-sky-950/30 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800/50 hover:bg-sky-100'
                : 'bg-slate-100 dark:bg-slate-800/70 text-slate-400 border-slate-200 dark:border-slate-700'
            }`}
            title={t.voiceToText || 'Voice → Text'}
          >
            {isTranscribing ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : isDictating ? (
              <Square className="w-3.5 h-3.5 fill-current" />
            ) : (
              <Mic className="w-3.5 h-3.5" />
            )}
            <span>{isDictating ? t.stopBtn || 'Stop' : isTranscribing ? '...' : t.voiceToTextShort || 'Voice→Text'}</span>
            {!isVerified && <Lock className="w-3 h-3" />}
          </button>
          {isVerified && (
            <select
              value={speechLanguage}
              onChange={(e) => {
                const next = e.target.value;
                setSpeechLanguage(next);
                saveStoredSpeechLang(next);
              }}
              aria-label="Speech recognition language"
              className="px-1.5 py-1.5 rounded-r-xl font-semibold border border-sky-200 dark:border-sky-800/50 bg-sky-50/90 dark:bg-sky-950/40 text-sky-800 dark:text-sky-200 focus:outline-none cursor-pointer max-w-[92px] truncate"
            >
              {SPEECH_LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code} className="bg-white dark:bg-[#19152f] text-slate-900 dark:text-slate-100">
                  {opt.label}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Text -> Voice */}
        <button
          type="button"
          onClick={handleTextToVoice}
          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl font-bold border transition ${
            isPlayingStream || isSynthesizing
              ? 'bg-emerald-600 text-white border-emerald-600 animate-pulse'
              : isVerified
              ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/50 hover:bg-emerald-100'
              : 'bg-slate-100 dark:bg-slate-800/70 text-slate-400 border-slate-200 dark:border-slate-700'
          }`}
          title={t.textToVoice || 'Text → Voice'}
        >
          {isSynthesizing ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : isPlayingStream ? (
            <Square className="w-3.5 h-3.5 fill-current" />
          ) : (
            <Volume2 className="w-3.5 h-3.5" />
          )}
          <span>{isPlayingStream ? t.stopBtn || 'Stop' : t.textToVoiceShort || 'Text→Voice'}</span>
          {!isVerified && <Lock className="w-3 h-3" />}
        </button>

        {/* 80 Post Text Colors (Post / Edit Post) */}
        {showColorPicker && (
          <button
            type="button"
            onClick={() => toggleDrawer('colors')}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl font-bold border transition ${
              activeDrawer === 'colors' || (selectedTextColor && selectedTextColor !== 'default')
                ? 'bg-fuchsia-600 text-white border-fuchsia-600 shadow-sm'
                : isVerified
                ? 'bg-fuchsia-50 dark:bg-fuchsia-950/30 text-fuchsia-700 dark:text-fuchsia-300 border-fuchsia-200 dark:border-fuchsia-800/50 hover:bg-fuchsia-100'
                : 'bg-slate-100 dark:bg-slate-800/70 text-slate-400 border-slate-200 dark:border-slate-700'
            }`}
            title={t.postTextColorLabel || '80 Text Colors'}
          >
            <Palette className="w-3.5 h-3.5" />
            <span>{t.postColorsShort || '80 Colors'}</span>
            {!isVerified && <Lock className="w-3 h-3" />}
          </button>
        )}
      </div>

      {toolError && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 text-xs text-amber-800 dark:text-amber-300">
          <span className="flex-1 min-w-[160px]">{toolError}</span>
          <div className="flex items-center gap-1.5">
            {needsSessionRefresh && (
              <button
                type="button"
                onClick={promptSessionRefresh}
                className="px-2.5 py-1 rounded-lg bg-[#7560DF] hover:bg-[#624ec7] text-white text-[11px] font-bold"
              >
                Sign In
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setToolError('');
                setNeedsSessionRefresh(false);
              }}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {isPlayingStream && !generatedAudio && (
        <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50 text-xs text-emerald-700 dark:text-emerald-300 font-semibold">
          <span className="flex items-center gap-2">
            <Volume2 className="w-4 h-4 animate-pulse" />
            Playing voice...
          </span>
          <button
            type="button"
            onClick={handleTextToVoice}
            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold"
          >
            {t.stopBtn || 'Stop'}
          </button>
        </div>
      )}

      {/* Text-to-Voice preview & optional direct Send */}
      {generatedAudio && (
        <div className="flex flex-wrap items-center gap-2 p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50">
          <audio
            src={generatedAudio.url}
            controls
            autoPlay={Boolean(generatedAudio.autoPlay)}
            className="h-8 flex-1 min-w-[180px]"
          />
          {onSendGeneratedVoice && (
            <button
              type="button"
              onClick={handleSendVoiceClip}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
            >
              <Send className="w-3.5 h-3.5" />
              {t.sendVoiceBtn || 'Send Voice'}
            </button>
          )}
          <button
            type="button"
            onClick={() => setGeneratedAudio(null)}
            className="p-1 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Premium Inline Emoji & World Flag Drawer */}
      {activeDrawer === 'emojis' && isVerified && (
        <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-[#1b1635] border border-amber-200/80 dark:border-amber-800/40 shadow-sm space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
              {EMOJI_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setEmojiCategory(cat.id)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition ${
                    emojiCategory === cat.id
                      ? 'bg-amber-500 text-white shadow-sm'
                      : 'bg-white dark:bg-[#261f47] text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {cat.icon} {cat.label}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => setActiveDrawer('none')} className="text-slate-400 hover:text-slate-600 shrink-0">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-7 sm:grid-cols-9 gap-1.5 max-h-48 overflow-y-auto">
            {filteredEmojis.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleInsertEmoji(item.id)}
                className="p-1 rounded-xl hover:bg-white dark:hover:bg-[#27204a] flex items-center justify-center transition transform hover:scale-110"
                title={item.label}
              >
                <PremiumEmojiInline item={item} size="md" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Sticker Pack Drawer */}
      {activeDrawer === 'stickers' && isVerified && (
        <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-[#1b1635] border border-[#7560DF]/25 shadow-sm">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
              {STICKER_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setStickerCategory(cat.id)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition ${
                    stickerCategory === cat.id
                      ? 'bg-[#7560DF] text-white'
                      : 'bg-white dark:bg-[#261f47] text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {cat.icon} {cat.label}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => setActiveDrawer('none')} className="text-slate-400 hover:text-slate-600 shrink-0">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 max-h-52 overflow-y-auto">
            {filteredStickers.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => handlePickSticker(st.id)}
                className="p-1.5 rounded-xl bg-white dark:bg-[#241d42] hover:ring-2 hover:ring-[#7560DF] flex flex-col items-center transition"
              >
                <PremiumStickerCard sticker={st} size="sm" />
                <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-300 truncate max-w-full mt-0.5">
                  {st.label}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 80-Color Text Picker Drawer */}
      {activeDrawer === 'colors' && showColorPicker && isVerified && (
        <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-[#1b1635] border border-fuchsia-200/80 dark:border-fuchsia-800/40 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-fuchsia-700 dark:text-fuchsia-300">
              {t.chooseTextColor50 || 'Choose Post Text Color (80 Solid & Gradient Colors)'}
            </span>
            <button type="button" onClick={() => setActiveDrawer('none')} className="text-slate-400 hover:text-slate-600">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-9 sm:grid-cols-11 gap-1.5 max-h-44 overflow-y-auto p-0.5">
            <button
              type="button"
              onClick={() => onSelectTextColor?.('default')}
              className={`h-7 rounded-lg border text-[10px] font-bold ${
                selectedTextColor === 'default'
                  ? 'ring-2 ring-[#7560DF] bg-white dark:bg-[#2b234d] text-slate-900 dark:text-white'
                  : 'bg-white dark:bg-[#221b3d] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-purple-900/40'
              }`}
            >
              Std
            </button>
            {VERIFIED_NAME_COLORS.map((col) => (
              <button
                key={col.id}
                type="button"
                onClick={() => onSelectTextColor?.(col.id)}
                title={col.name}
                className={`h-7 rounded-lg border transition ${
                  selectedTextColor === col.id
                    ? 'ring-2 ring-offset-1 ring-[#7560DF] scale-105 border-white'
                    : 'border-white/40 dark:border-black/30 hover:scale-105'
                }`}
                style={{ background: col.swatch }}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

interface MessageVoiceTextActionProps {
  mode: 'tts' | 'stt';
  text?: string;
  audioUrl?: string;
  onRequireVerified?: () => void;
  onDarkBubble?: boolean;
  language?: AppLanguage;
}

export const MessageVoiceTextAction: React.FC<MessageVoiceTextActionProps> = ({
  mode,
  text,
  audioUrl,
  onRequireVerified,
  onDarkBubble = false,
  language = 'en',
}) => {
  const { currentUser, userProfile, isUserGoldVerified, getValidIdToken, promptSessionRefresh } = useAuth();
  const { language: ctxLanguage } = useLanguage();
  const effectiveLang = language !== 'en' ? language : ctxLanguage;
  const isVerified = isUserGoldVerified(currentUser?.uid || userProfile?.userId);
  const t = TRANSLATIONS[effectiveLang] || TRANSLATIONS.en;

  const [loading, setLoading] = useState(false);
  const [isPlayingStream, setIsPlayingStream] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [ttsState, setTtsState] = useState<{ url: string; autoPlay: boolean } | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [needsRefresh, setNeedsRefresh] = useState(false);
  const [speechLanguage, setSpeechLanguage] = useState<string>(readStoredSpeechLang);
  const ttsStreamCtrlRef = useRef<StreamingTtsController | null>(null);

  useEffect(() => {
    const onLangChanged = (ev: Event) => {
      const next = (ev as CustomEvent<string>).detail;
      if (typeof next === 'string') setSpeechLanguage(next);
    };
    window.addEventListener(STT_LANG_EVENT, onLangChanged);
    return () => {
      window.removeEventListener(STT_LANG_EVENT, onLangChanged);
      ttsStreamCtrlRef.current?.stop();
    };
  }, []);

  if (mode === 'tts' && !stripTokensForSpeech(text)) return null;
  if (mode === 'stt' && !audioUrl) return null;

  const handleAction = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isVerified || !currentUser) {
      setErrorMsg(t.verifiedOnlyFeatureNotice || 'Verified status required');
      onRequireVerified?.();
      return;
    }

    if (mode === 'tts' && (loading || isPlayingStream)) {
      ttsStreamCtrlRef.current?.stop();
      ttsStreamCtrlRef.current = null;
      setLoading(false);
      setIsPlayingStream(false);
      return;
    }

    setErrorMsg('');
    setNeedsRefresh(false);
    setLoading(true);
    try {
      if (mode === 'tts') {
        setTtsState(null);
        const ctrl = startStreamingSpeechWithVerifiedGemini(
          text || '',
          (force) => getValidIdToken(Boolean(force)),
          {
            onPlaybackStart: () => {
              setLoading(false);
              setIsPlayingStream(true);
            },
            onPlaybackEnd: () => {
              setIsPlayingStream(false);
            },
          }
        );
        ttsStreamCtrlRef.current = ctrl;
        const res = await ctrl.promise;
        setTtsState({ url: res.url, autoPlay: res.cached });
      } else if (audioUrl) {
        const idToken = await getValidIdToken(true);
        if (!idToken) {
          setNeedsRefresh(true);
          throw new Error('Sign in once to refresh your session.');
        }
        const out = await transcribeAudioWithVerifiedGemini(audioUrl, idToken, speechLanguage);
        setTranscript(out || '(No speech detected)');
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      if (err?.status === 401) {
        setNeedsRefresh(true);
      }
      setErrorMsg(err?.message || 'Action failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mt-1 space-y-1">
      <div className="inline-flex items-center gap-1">
        <button
          type="button"
          onClick={handleAction}
          disabled={mode === 'stt' && loading}
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold transition ${
            isPlayingStream
              ? 'bg-emerald-600 text-white'
              : onDarkBubble
              ? 'bg-white/15 hover:bg-white/25 text-white'
              : isVerified
              ? 'bg-slate-100 dark:bg-[#231d3d] hover:bg-slate-200 dark:hover:bg-[#2d2550] text-slate-700 dark:text-slate-200'
              : 'bg-slate-100/80 dark:bg-slate-800/60 text-slate-400'
          }`}
        >
          {loading ? (
            <Loader2 className="w-3 h-3 animate-spin" />
          ) : isPlayingStream ? (
            <Square className="w-3 h-3 fill-current" />
          ) : mode === 'tts' ? (
            <Volume2 className="w-3 h-3" />
          ) : (
            <FileText className="w-3 h-3" />
          )}
          <span>
            {mode === 'tts'
              ? isPlayingStream
                ? t.stopBtn || 'Stop'
                : t.textToVoiceShort || 'Voice'
              : t.voiceToTextShort || 'Text'}
          </span>
          {!isVerified && <Lock className="w-2.5 h-2.5" />}
        </button>

        {mode === 'stt' && isVerified && (
          <select
            value={speechLanguage}
            onClick={(ev) => ev.stopPropagation()}
            onChange={(ev) => {
              ev.stopPropagation();
              const next = ev.target.value;
              setSpeechLanguage(next);
              saveStoredSpeechLang(next);
            }}
            aria-label="Voice message language"
            className={`px-1 py-0.5 rounded-lg text-[10px] font-semibold focus:outline-none cursor-pointer max-w-[78px] truncate ${
              onDarkBubble
                ? 'bg-white/15 text-white'
                : 'bg-slate-100 dark:bg-[#231d3d] text-slate-700 dark:text-slate-200'
            }`}
          >
            {SPEECH_LANGUAGE_OPTIONS.map((opt) => (
              <option key={opt.code} value={opt.code} className="bg-white dark:bg-[#19152f] text-slate-900 dark:text-slate-100">
                {opt.label}
              </option>
            ))}
          </select>
        )}
      </div>

      {ttsState && (
        <audio src={ttsState.url} controls autoPlay={ttsState.autoPlay} className="h-7 w-full max-w-[240px] mt-1" />
      )}

      {transcript && (
        <p
          className={`text-xs px-2.5 py-1.5 rounded-xl border ${
            onDarkBubble
              ? 'bg-black/20 border-white/20 text-white'
              : 'bg-slate-50 dark:bg-[#19152f] border-slate-200 dark:border-purple-900/40 text-slate-800 dark:text-slate-100'
          }`}
        >
          {transcript}
        </p>
      )}

      {errorMsg && (
        <div className="flex items-center gap-1.5 text-[10px] text-rose-500 font-medium">
          <span>{errorMsg}</span>
          {needsRefresh && (
            <button
              type="button"
              onClick={(ev) => {
                ev.stopPropagation();
                promptSessionRefresh();
              }}
              className="underline font-bold text-[#7560DF] dark:text-[#B09EFC]"
            >
              Sign In
            </button>
          )}
        </div>
      )}
    </div>
  );
};
