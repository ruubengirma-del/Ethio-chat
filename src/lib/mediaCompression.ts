/**
 * Client-side high efficiency media compression utility
 * Compresses images via Canvas API and validates + persists videos to cloud Firestore chunks.
 */
import { Bytes, doc, getDoc, setDoc, writeBatch, deleteDoc } from 'firebase/firestore';
import { auth, db } from './firebase';

export type CloudMediaScope =
  | 'avatar'
  | 'cover'
  | 'post'
  | 'story'
  | 'comment'
  | 'chat'
  | 'team'
  | 'group'
  | 'wallpaper'
  | 'evidence'
  | 'profile_video'
  | 'media';

const CLOUDINARY_FREE_MAX_VIDEO_BYTES = 95 * 1024 * 1024; // 95 MB (safely under Cloudinary free 100 MB video cap)

let cloudStatusCache: { configured: boolean; checkedAt: number } | null = null;

async function isCloudMediaConfigured(): Promise<boolean> {
  const now = Date.now();
  if (cloudStatusCache) {
    const ttl = cloudStatusCache.configured ? 5 * 60 * 1000 : 60 * 1000;
    if (now - cloudStatusCache.checkedAt < ttl) {
      return cloudStatusCache.configured;
    }
  }
  try {
    const resp = await fetch('/api/media/cloud-status');
    const data = await resp.json().catch(() => ({}));
    const configured = Boolean(resp.ok && data?.configured);
    cloudStatusCache = { configured, checkedAt: now };
    return configured;
  } catch {
    return false;
  }
}

export function deriveCloudinaryThumbUrl(url: string, width = 320, height = 320): string | null {
  if (!url || typeof url !== 'string') return null;
  if (!url.startsWith('https://res.cloudinary.com/') || !url.includes('/image/upload/')) {
    return null;
  }
  const transform = `c_limit,w_${width},h_${height},q_auto,f_auto`;
  return url.replace('/image/upload/', `/image/upload/${transform}/`);
}

export function deriveCloudinaryPlayableVideoUrl(url: string): string {
  if (!url || typeof url !== 'string') return url;
  if (!url.startsWith('https://res.cloudinary.com/') || !url.includes('/video/upload/')) {
    return url;
  }
  if (url.includes('/video/upload/f_mp4,')) return url;
  const transformed = url.replace('/video/upload/', '/video/upload/f_mp4,vc_h264,q_auto:eco/');
  return transformed.replace(/\.(webm|mov|mkv|avi|3gp|ogv)(\?.*)?$/i, '.mp4$2');
}

async function getCloudUploadSignature(
  scope: CloudMediaScope,
  resourceType: 'image' | 'video',
  fileSize?: number
): Promise<{
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  publicId: string;
  resourceType: 'image' | 'video';
  signature: string;
} | null> {
  const user = auth.currentUser;
  if (!user) return null;
  const idToken = await user.getIdToken().catch(() => '');
  if (!idToken) return null;

  const resp = await fetch('/api/media/cloud-sign', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({
      scope,
      resourceType,
      ...(typeof fileSize === 'number' && fileSize > 0 ? { fileSize } : {}),
    }),
  });
  if (!resp.ok) {
    if (resp.status === 503) {
      cloudStatusCache = { configured: false, checkedAt: Date.now() };
    }
    return null;
  }
  const data = await resp.json().catch(() => ({}));
  if (!data?.ok || !data?.cloudName || !data?.signature || !data?.apiKey) return null;
  return data;
}

function uploadFileToCloudinaryWithProgress(params: {
  file: Blob | File;
  fileName: string;
  sign: {
    cloudName: string;
    apiKey: string;
    timestamp: number;
    folder: string;
    publicId: string;
    resourceType: 'image' | 'video';
    signature: string;
  };
  onProgress?: (percent: number) => void;
}): Promise<{ secureUrl: string; bytes: number; format?: string }> {
  const { file, fileName, sign, onProgress } = params;
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(sign.cloudName)}/${sign.resourceType}/upload`;
    xhr.open('POST', endpoint, true);

    if (onProgress) {
      xhr.upload.onprogress = (evt) => {
        if (evt.lengthComputable && evt.total > 0) {
          onProgress(Math.min(99, Math.round((evt.loaded / evt.total) * 99)));
        }
      };
    }

    xhr.onload = () => {
      try {
        const parsed = JSON.parse(xhr.responseText || '{}') as {
          secure_url?: string;
          bytes?: number;
          format?: string;
          error?: { message?: string };
        };
        if (xhr.status >= 200 && xhr.status < 300 && parsed.secure_url) {
          resolve({
            secureUrl: parsed.secure_url,
            bytes: Number(parsed.bytes || file.size || 0),
            format: parsed.format,
          });
          return;
        }
        reject(new Error(parsed?.error?.message || 'Cloud media upload failed.'));
      } catch {
        reject(new Error('Cloud media upload returned an invalid response.'));
      }
    };

    xhr.onerror = () => reject(new Error('Network error while uploading to cloud storage.'));
    xhr.onabort = () => reject(new Error('Cloud media upload cancelled.'));

    const formData = new FormData();
    formData.append('file', file, fileName);
    formData.append('api_key', sign.apiKey);
    formData.append('timestamp', String(sign.timestamp));
    formData.append('folder', sign.folder);
    formData.append('public_id', sign.publicId);
    formData.append('signature', sign.signature);
    xhr.send(formData);
  });
}

async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const resp = await fetch(dataUrl);
  return resp.blob();
}

export async function compressImage(
  file: File | Blob, 
  maxWidth: number = 1080, 
  maxHeight: number = 1080, 
  quality: number = 0.78,
  options?: { uploadToCloud?: boolean; scope?: CloudMediaScope }
): Promise<{ dataUrl: string; sizeBytes: number; originalSize: number }> {
  const originalSize = file.size;

  const compressed = await new Promise<{ dataUrl: string; sizeBytes: number; originalSize: number }>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;

        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas 2D context unavailable'));
          return;
        }

        // Smooth high quality scaling
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);

        // Convert to JPEG
        const format = 'image/jpeg';
        const dataUrl = canvas.toDataURL(format, quality);
        const approxSize = Math.round((dataUrl.length * 3) / 4);

        resolve({
          dataUrl,
          sizeBytes: approxSize,
          originalSize
        });
      };
      img.onerror = () => reject(new Error('Failed to load image for compression'));
      img.src = event.target?.result as string;
    };
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });

  if (options?.uploadToCloud === false) {
    return compressed;
  }

  // Upload compressed image directly to Cloudinary when configured so Firestore stores only a tiny URL
  try {
    const configured = await isCloudMediaConfigured();
    if (configured && auth.currentUser) {
      const sign = await getCloudUploadSignature(options?.scope || 'media', 'image');
      if (sign) {
        const blob = await dataUrlToBlob(compressed.dataUrl);
        const uploaded = await uploadFileToCloudinaryWithProgress({
          file: blob,
          fileName: 'photo.jpg',
          sign,
        });
        return {
          dataUrl: uploaded.secureUrl,
          sizeBytes: uploaded.bytes || compressed.sizeBytes,
          originalSize,
        };
      }
    }
  } catch (err) {
    console.warn('Cloud image upload fallback to inline data URL:', err);
  }

  return compressed;
}

/**
 * Handle small inline video files (e.g. Stories / Report evidence stored in Firestore/email)
 */
export async function processVideoFile(file: File): Promise<{
  dataUrl: string;
  thumbnailUrl: string;
  duration: number;
  sizeBytes: number;
}> {
  return new Promise((resolve, reject) => {
    // Limit raw inline video in Firestore/email to 20MB
    if (file.size > 20 * 1024 * 1024) {
      reject(new Error('Video size exceeds 20MB limit. Please select a shorter video.'));
      return;
    }

    const video = document.createElement('video');
    video.preload = 'metadata';
    const blobUrl = URL.createObjectURL(file);
    video.src = blobUrl;

    video.onloadedmetadata = () => {
      // Seek slightly into video for good thumbnail
      video.currentTime = Math.min(1.0, video.duration / 2);
    };

    video.onseeked = () => {
      const canvas = document.createElement('canvas');
      canvas.width = Math.min(video.videoWidth, 640);
      canvas.height = Math.round((canvas.width / (video.videoWidth || 1)) * video.videoHeight);
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      }
      const thumbnailUrl = canvas.toDataURL('image/jpeg', 0.7);

      const reader = new FileReader();
      reader.onload = (e) => {
        resolve({
          dataUrl: e.target?.result as string,
          thumbnailUrl,
          duration: Math.round(video.duration),
          sizeBytes: file.size
        });
        URL.revokeObjectURL(blobUrl);
      };
      reader.readAsDataURL(file);
    };

    video.onerror = () => {
      URL.revokeObjectURL(blobUrl);
      reject(new Error('Unable to read video file. Format may not be supported by browser.'));
    };
  });
}

export const MAX_CHAT_VIDEO_BYTES = 50 * 1024 * 1024; // 50 MB
export const MAX_REGULAR_VIDEO_SECONDS = 15; // Regular users: max 15 seconds
export const MAX_VERIFIED_VIDEO_SECONDS = 40; // Verified users: max 40 seconds
export const MAX_COMPRESSED_VIDEO_BYTES = 2_000_000; // Strictly under 2 MB (both decimal & MiB)
export const MAX_POST_VIDEO_BYTES = 95 * 1024 * 1024; // Raw input allowed before compression
export const MAX_POST_VIDEO_SECONDS = MAX_VERIFIED_VIDEO_SECONDS;
export const MAX_PROFILE_VIDEO_BYTES = 50 * 1024 * 1024; // Raw input allowed before compression
export const MAX_PROFILE_VIDEO_SECONDS = 30; // Strictly up to 30 seconds for Verified profile intro video

function getSupportedRecorderMimeType(): { mimeType: string; ext: string } {
  const candidates: Array<{ mimeType: string; ext: string }> = [
    { mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
    { mimeType: 'video/mp4;codecs=avc1,mp4a.40.2', ext: 'mp4' },
    { mimeType: 'video/mp4', ext: 'mp4' },
    { mimeType: 'video/webm;codecs=vp9,opus', ext: 'webm' },
    { mimeType: 'video/webm;codecs=vp8,opus', ext: 'webm' },
    { mimeType: 'video/webm', ext: 'webm' },
  ];
  if (typeof MediaRecorder !== 'undefined' && typeof MediaRecorder.isTypeSupported === 'function') {
    for (const c of candidates) {
      if (MediaRecorder.isTypeSupported(c.mimeType)) {
        return c;
      }
    }
  }
  return { mimeType: 'video/webm', ext: 'webm' };
}

function makeEven(n: number): number {
  const rounded = Math.max(2, Math.round(n));
  return rounded % 2 === 0 ? rounded : rounded - 1;
}

async function runSingleVideoCompressPass(params: {
  file: File;
  durationSec: number;
  targetBytes: number;
  maxDimension: number;
  fps: number;
  audioBitrate: number;
  onProgress?: (pct: number) => void;
}): Promise<File> {
  const { file, durationSec, targetBytes, maxDimension, fps, audioBitrate, onProgress } = params;
  const safeDuration = Math.max(1, durationSec);
  const totalBitsBudget = targetBytes * 8;
  const rawVideoBitrate = Math.floor(totalBitsBudget / safeDuration - audioBitrate);
  const videoBitrate = Math.max(110_000, Math.min(1_050_000, rawVideoBitrate));
  const format = getSupportedRecorderMimeType();

  return new Promise<File>((resolve, reject) => {
    const video = document.createElement('video');
    video.playsInline = true;
    video.preload = 'auto';
    video.crossOrigin = 'anonymous';
    const blobUrl = URL.createObjectURL(file);
    video.src = blobUrl;

    let audioCtx: AudioContext | null = null;
    let recorder: MediaRecorder | null = null;
    let rafId = 0;
    let intervalId: ReturnType<typeof setInterval> | null = null;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    let finished = false;
    let canvasStream: MediaStream | null = null;

    const cleanup = () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (intervalId) clearInterval(intervalId);
      if (timeoutId) clearTimeout(timeoutId);
      try {
        video.pause();
      } catch {
        // ignore
      }
      video.src = '';
      URL.revokeObjectURL(blobUrl);
      if (canvasStream) {
        canvasStream.getTracks().forEach((t) => {
          try {
            t.stop();
          } catch {
            // ignore
          }
        });
      }
      if (audioCtx) {
        audioCtx.close().catch(() => {});
      }
    };

    const fail = (err: Error) => {
      if (finished) return;
      finished = true;
      try {
        if (recorder && recorder.state !== 'inactive') recorder.stop();
      } catch {
        // ignore
      }
      cleanup();
      reject(err);
    };

    timeoutId = setTimeout(() => {
      fail(new Error('Video compression timed out. Please try a shorter or smaller video.'));
    }, Math.max(25000, Math.ceil(safeDuration * 1800) + 18000));

    video.onerror = () => {
      fail(new Error('Unable to decode this video for compression.'));
    };

    video.onloadedmetadata = async () => {
      try {
        const srcW = video.videoWidth || 640;
        const srcH = video.videoHeight || 360;
        const longest = Math.max(srcW, srcH);
        const scale = longest > maxDimension ? maxDimension / longest : 1;
        const outW = makeEven(srcW * scale);
        const outH = makeEven(srcH * scale);

        const canvas = document.createElement('canvas');
        canvas.width = outW;
        canvas.height = outH;
        const ctx = canvas.getContext('2d');
        if (!ctx || typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
          fail(new Error('This browser cannot compress videos automatically. Please pick a video under 2 MB.'));
          return;
        }

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        canvasStream = canvas.captureStream(fps);
        const combinedTracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];

        // Silently route audio into MediaRecorder so user does not hear loud playback during compression
        let playMutedFallback = false;
        const AudioCtxCtor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AudioCtxCtor) {
          try {
            audioCtx = new AudioCtxCtor();
            if (audioCtx.state === 'suspended') {
              await audioCtx.resume().catch(() => {});
            }
            const source = audioCtx.createMediaElementSource(video);
            const destination = audioCtx.createMediaStreamDestination();
            source.connect(destination);
            destination.stream.getAudioTracks().forEach((track) => combinedTracks.push(track));
          } catch {
            playMutedFallback = true;
          }
        } else {
          playMutedFallback = true;
        }

        if (playMutedFallback) {
          video.muted = true;
        }

        const combinedStream = new MediaStream(combinedTracks);
        const chunks: BlobPart[] = [];
        try {
          recorder = new MediaRecorder(combinedStream, {
            mimeType: format.mimeType,
            videoBitsPerSecond: videoBitrate,
            audioBitsPerSecond: audioBitrate,
          });
        } catch {
          recorder = new MediaRecorder(combinedStream, {
            videoBitsPerSecond: videoBitrate,
          });
        }

        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) chunks.push(ev.data);
        };

        recorder.onerror = () => {
          fail(new Error('Video compression failed while encoding.'));
        };

        recorder.onstop = () => {
          if (finished) return;
          finished = true;
          const outMime = (recorder?.mimeType || format.mimeType).split(';')[0] || 'video/webm';
          const outBlob = new Blob(chunks, { type: outMime });
          const baseName = (file.name || 'video').replace(/\.[^.]+$/, '');
          const ext = outMime.includes('mp4') ? 'mp4' : 'webm';
          cleanup();
          if (outBlob.size === 0) {
            reject(new Error('Compressed video output was empty. Please try another video.'));
            return;
          }
          resolve(new File([outBlob], `${baseName}.${ext}`, { type: outMime }));
        };

        const drawFrame = () => {
          if (finished) return;
          if (!video.paused && !video.ended) {
            ctx.drawImage(video, 0, 0, outW, outH);
            if (onProgress) {
              const pct = Math.min(99, Math.round((video.currentTime / safeDuration) * 100));
              onProgress(pct);
            }
          }
          if (!finished) {
            rafId = requestAnimationFrame(drawFrame);
          }
        };

        video.onended = () => {
          if (onProgress) onProgress(100);
          setTimeout(() => {
            try {
              if (recorder && recorder.state !== 'inactive') recorder.stop();
            } catch {
              fail(new Error('Could not finalize compressed video.'));
            }
          }, 120);
        };

        video.currentTime = 0;
        ctx.drawImage(video, 0, 0, outW, outH);
        recorder.start(250);
        rafId = requestAnimationFrame(drawFrame);

        try {
          await video.play();
        } catch {
          video.muted = true;
          await video.play();
        }

        // Backup frame pump in case tab throttles requestAnimationFrame
        intervalId = setInterval(() => {
          if (!finished && !video.paused && !video.ended) {
            ctx.drawImage(video, 0, 0, outW, outH);
          }
        }, Math.round(1000 / fps));
      } catch (err) {
        fail(err instanceof Error ? err : new Error('Video compression failed.'));
      }
    };
  });
}

/**
 * Compresses a video file in-browser so the final file is strictly under 2 MB.
 * If the file is already strictly under 2 MB, returns it unchanged to preserve quality.
 */
export async function compressVideoUnder2MB(
  file: File,
  durationSec: number,
  onProgress?: (pct: number) => void
): Promise<File> {
  if (file.size < MAX_COMPRESSED_VIDEO_BYTES) {
    if (onProgress) onProgress(100);
    return file;
  }

  // Pass 1: balanced quality targeting ~1.65 MB (headroom below strict 2.00 MB cap)
  const pass1MaxDim = durationSec > 26 ? 426 : durationSec > 15 ? 540 : 640;
  const pass1Fps = durationSec > 28 ? 20 : 24;
  const pass1Audio = durationSec > 25 ? 32_000 : 48_000;

  const first = await runSingleVideoCompressPass({
    file,
    durationSec,
    targetBytes: 1_650_000,
    maxDimension: pass1MaxDim,
    fps: pass1Fps,
    audioBitrate: pass1Audio,
    onProgress: (p) => onProgress?.(Math.min(90, Math.round(p * 0.9))),
  });

  if (first.size < MAX_COMPRESSED_VIDEO_BYTES) {
    onProgress?.(100);
    return first;
  }

  // Pass 2: tighter bitrate & smaller resolution if encoder slightly overshot 2 MB
  const second = await runSingleVideoCompressPass({
    file,
    durationSec,
    targetBytes: 1_200_000,
    maxDimension: 360,
    fps: 18,
    audioBitrate: 32_000,
    onProgress: (p) => onProgress?.(90 + Math.round(p * 0.1)),
  });

  if (second.size < MAX_COMPRESSED_VIDEO_BYTES) {
    onProgress?.(100);
    return second;
  }

  const finalMB = (second.size / (1024 * 1024)).toFixed(2);
  throw new Error(
    `Video could not be compressed under 2 MB (got ${finalMB} MB). Please choose a shorter or smaller clip.`
  );
}

export function getVideoDurationSeconds(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    const blobUrl = URL.createObjectURL(file);
    let settled = false;

    const cleanup = () => {
      URL.revokeObjectURL(blobUrl);
    };

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error('Could not read video duration. Please choose a valid video file.'));
    }, 12000);

    video.onloadedmetadata = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      const dur = video.duration;
      cleanup();
      if (!Number.isFinite(dur) || dur <= 0) {
        reject(new Error('Unable to determine video duration. Please try another video.'));
        return;
      }
      resolve(dur);
    };

    video.onerror = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      cleanup();
      reject(new Error('Unable to read video file. Format may not be supported.'));
    };

    video.src = blobUrl;
  });
}

export const PERSISTENT_CHUNK_BYTES = 700 * 1024; // 700 KB binary chunks (< 1 MiB Firestore limit)

async function persistVideoChunksToFirestore(params: {
  mediaId: string;
  fileName: string;
  mimeType: string;
  scope: 'chat' | 'post';
  file: File;
  fastMode?: boolean;
  onProgress?: (percent: number) => void;
}): Promise<void> {
  const { mediaId, fileName, mimeType, scope, file, fastMode, onProgress } = params;
  const ownerId = auth.currentUser?.uid || 'anonymous';
  const totalSize = file.size;
  const chunkCount = Math.max(1, Math.ceil(totalSize / PERSISTENT_CHUNK_BYTES));

  await setDoc(doc(db, 'mediaFiles', mediaId), {
    mediaId,
    ownerId,
    scope,
    fileName,
    mimeType,
    totalSize,
    chunkSize: PERSISTENT_CHUNK_BYTES,
    chunkCount,
    createdAt: new Date().toISOString(),
  });

  const BATCH_CHUNKS = fastMode ? 8 : 4; // Verified fastMode commits larger parallel batches
  for (let startIdx = 0; startIdx < chunkCount; startIdx += BATCH_CHUNKS) {
    const endIdx = Math.min(startIdx + BATCH_CHUNKS, chunkCount);
    const batch = writeBatch(db);

    const sliceBuffers = await Promise.all(
      Array.from({ length: endIdx - startIdx }, (_, offset) => {
        const idx = startIdx + offset;
        const byteStart = idx * PERSISTENT_CHUNK_BYTES;
        const byteEnd = Math.min(byteStart + PERSISTENT_CHUNK_BYTES, totalSize);
        return file.slice(byteStart, byteEnd).arrayBuffer();
      })
    );

    for (let offset = 0; offset < sliceBuffers.length; offset++) {
      const idx = startIdx + offset;
      const uint8 = new Uint8Array(sliceBuffers[offset]);

      batch.set(doc(db, 'mediaFiles', mediaId, 'chunks', String(idx)), {
        mediaId,
        chunkIndex: idx,
        data: Bytes.fromUint8Array(uint8),
      });
    }

    await batch.commit();
    if (onProgress) {
      onProgress(Math.min(99, 50 + Math.round((endIdx / chunkCount) * 49)));
    }
  }
}

export async function deletePersistedVideoMedia(mediaUrl?: string): Promise<void> {
  if (!mediaUrl || typeof mediaUrl !== 'string') return;

  // Delete external Cloudinary asset if configured and owned by caller
  if (mediaUrl.startsWith('https://res.cloudinary.com/')) {
    try {
      const idToken = await auth.currentUser?.getIdToken().catch(() => '');
      if (idToken) {
        await fetch('/api/media/cloud-delete', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({ url: mediaUrl }),
        }).catch(() => {});
      }
    } catch {
      // ignore cloud cleanup error
    }
    return;
  }

  const match = mediaUrl.match(/\/api\/media\/stream\/([a-zA-Z0-9_.-]+)/);
  if (!match) return;
  const fileId = match[1];
  const mediaId = fileId.replace(/\.[^.]+$/, '');

  // Delete server disk cache if present
  fetch(`/api/media/stream/${encodeURIComponent(fileId)}`, { method: 'DELETE' }).catch(() => {});

  if (!/^[a-zA-Z0-9_-]+$/.test(mediaId)) return;
  try {
    const metaRef = doc(db, 'mediaFiles', mediaId);
    const metaSnap = await getDoc(metaRef);
    if (metaSnap.exists()) {
      const data = metaSnap.data() as { chunkCount?: number };
      const count = Number(data?.chunkCount || 0);
      const DELETE_BATCH = 150;
      for (let i = 0; i < count; i += DELETE_BATCH) {
        const batch = writeBatch(db);
        const end = Math.min(i + DELETE_BATCH, count);
        for (let idx = i; idx < end; idx++) {
          batch.delete(doc(db, 'mediaFiles', mediaId, 'chunks', String(idx)));
        }
        await batch.commit().catch(() => {});
      }
      await deleteDoc(metaRef).catch(() => {});
    }
  } catch {
    // ignore cleanup error
  }
}

export async function uploadVideoInChunks(
  file: File,
  scope: 'chat' | 'post' | 'story' | 'profile_video',
  onProgress?: (percent: number) => void,
  options?: { fastMode?: boolean }
): Promise<{ url: string; sizeBytes: number; mimeType: string }> {
  // Upload directly to Cloudinary when configured (zero Firestore video chunks written!)
  if (file.size <= CLOUDINARY_FREE_MAX_VIDEO_BYTES) {
    try {
      const configured = await isCloudMediaConfigured();
      if (configured && auth.currentUser) {
        const sign = await getCloudUploadSignature(scope, 'video', file.size);
        if (sign) {
          const uploaded = await uploadFileToCloudinaryWithProgress({
            file,
            fileName: file.name || 'video.mp4',
            sign,
            onProgress,
          });
          if (onProgress) onProgress(100);
          return {
            url: deriveCloudinaryPlayableVideoUrl(uploaded.secureUrl),
            sizeBytes: uploaded.bytes || file.size,
            mimeType: 'video/mp4',
          };
        }
      }
    } catch (err) {
      console.warn('Cloud video upload fallback to server/Firestore:', err);
    }
  }

  const fallbackScope: 'chat' | 'post' = scope === 'chat' ? 'chat' : 'post';

  const fastMode = Boolean(options?.fastMode);
  const initResp = await fetch('/api/media/upload-init', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      scope: fallbackScope,
      fileName: file.name || 'video.mp4',
      mimeType: file.type || 'video/mp4',
      totalSize: file.size,
    }),
  });

  const initData = await initResp.json().catch(() => ({}));
  if (!initResp.ok || !initData?.uploadId) {
    throw new Error(initData?.error || 'Failed to start video upload.');
  }

  const uploadId = String(initData.uploadId);
  const finalFileName = String(initData.finalFileName || `${uploadId}.mp4`);
  const chunkSize = fastMode ? Math.floor(7.5 * 1024 * 1024) : 4 * 1024 * 1024;
  let offset = 0;

  while (offset < file.size) {
    const end = Math.min(offset + chunkSize, file.size);
    const slice = file.slice(offset, end);

    const chunkResp = await fetch(
      `/api/media/upload-chunk?uploadId=${encodeURIComponent(uploadId)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/octet-stream' },
        body: slice,
      }
    );

    if (!chunkResp.ok) {
      const errData = await chunkResp.json().catch(() => ({}));
      throw new Error(errData?.error || 'Video upload interrupted. Please try again.');
    }

    offset = end;
    if (onProgress) {
      onProgress(Math.min(50, Math.round((offset / file.size) * 50)));
    }
  }

  const completeResp = await fetch('/api/media/upload-complete', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ uploadId }),
  });

  const completeData = await completeResp.json().catch(() => ({}));
  if (!completeResp.ok || !completeData?.url) {
    throw new Error(completeData?.error || 'Failed to finalize video upload.');
  }

  const resolvedMime = String(completeData.mimeType || file.type || 'video/mp4');

  // Persist video permanently to Firestore so it works across restarts & for all users until deleted by author
  await persistVideoChunksToFirestore({
    mediaId: uploadId,
    fileName: finalFileName,
    mimeType: resolvedMime,
    scope: fallbackScope,
    file,
    fastMode,
    onProgress,
  });

  if (onProgress) onProgress(100);
  return {
    url: String(completeData.url),
    sizeBytes: Number(completeData.fileSize || file.size),
    mimeType: resolvedMime,
  };
}

/**
 * Post Video Validation, Compression & Upload:
 * - Regular users: max 15 seconds
 * - Verified users: max 40 seconds
 * - Automatically compressed so final file is strictly under 2 MB
 */
export async function processPostVideoFile(
  file: File,
  onProgress?: (percent: number) => void,
  options?: {
    fastMode?: boolean;
    isVerified?: boolean;
    scope?: 'post' | 'story';
    onStage?: (stage: 'compressing' | 'uploading', percent: number) => void;
  }
): Promise<{
  url: string;
  duration: number;
  sizeBytes: number;
  originalSizeBytes: number;
  mimeType: string;
}> {
  if (file.size > MAX_POST_VIDEO_BYTES) {
    const fileMB = (file.size / (1024 * 1024)).toFixed(1);
    throw new Error(`Video rejected: ${fileMB} MB is too large to process (max 95 MB raw input).`);
  }

  const isVerified = Boolean(options?.isVerified);
  const maxSeconds = isVerified ? MAX_VERIFIED_VIDEO_SECONDS : MAX_REGULAR_VIDEO_SECONDS;
  const duration = await getVideoDurationSeconds(file);

  if (duration > maxSeconds + 0.5) {
    throw new Error(
      isVerified
        ? `Verified accounts can post videos up to ${MAX_VERIFIED_VIDEO_SECONDS} seconds (selected: ${Math.round(duration)}s).`
        : `Regular accounts can post videos up to ${MAX_REGULAR_VIDEO_SECONDS} seconds (selected: ${Math.round(duration)}s). Upgrade to Verified for up to ${MAX_VERIFIED_VIDEO_SECONDS}s!`
    );
  }

  const originalSizeBytes = file.size;
  const compressedFile = await compressVideoUnder2MB(file, duration, (pct) => {
    options?.onStage?.('compressing', pct);
    onProgress?.(Math.round(pct * 0.6));
  });

  if (compressedFile.size >= MAX_COMPRESSED_VIDEO_BYTES) {
    throw new Error('Video must be under 2 MB after compression. Please pick a shorter clip.');
  }

  const uploaded = await uploadVideoInChunks(
    compressedFile,
    options?.scope || 'post',
    (pct) => {
      options?.onStage?.('uploading', pct);
      onProgress?.(60 + Math.round(pct * 0.4));
    },
    options
  );
  return {
    url: uploaded.url,
    duration: Math.max(1, Math.min(maxSeconds, Math.round(duration))),
    sizeBytes: compressedFile.size,
    originalSizeBytes,
    mimeType: uploaded.mimeType,
  };
}

/**
 * Story Video Validation, Compression & Upload:
 * - Regular users: max 15 seconds
 * - Verified users: max 40 seconds
 * - Automatically compressed so final file is strictly under 2 MB
 */
export async function processStoryVideoFile(
  file: File,
  onProgress?: (percent: number) => void,
  options?: {
    fastMode?: boolean;
    isVerified?: boolean;
    onStage?: (stage: 'compressing' | 'uploading', percent: number) => void;
  }
): Promise<{
  url: string;
  duration: number;
  sizeBytes: number;
  originalSizeBytes: number;
  mimeType: string;
}> {
  return processPostVideoFile(file, onProgress, {
    ...options,
    scope: 'story',
  });
}

/**
 * Verified-Only 30-Second Profile Video Validation, Compression & Upload:
 * - Must be <= 30 seconds
 * - Automatically compressed strictly under 2 MB
 */
export async function processProfileVideoFile(
  file: File,
  onProgress?: (percent: number) => void,
  options?: { fastMode?: boolean }
): Promise<{ url: string; duration: number; sizeBytes: number; mimeType: string }> {
  if (file.size > MAX_PROFILE_VIDEO_BYTES) {
    const fileMB = (file.size / (1024 * 1024)).toFixed(1);
    throw new Error(`Profile video rejected: ${fileMB} MB exceeds the 50 MB raw input limit.`);
  }

  const duration = await getVideoDurationSeconds(file);
  if (duration > MAX_PROFILE_VIDEO_SECONDS + 0.5) {
    throw new Error(
      `Profile video must be 30 seconds or shorter (selected: ${Math.round(duration)}s).`
    );
  }

  const compressedFile = await compressVideoUnder2MB(file, duration, (pct) => {
    onProgress?.(Math.round(pct * 0.6));
  });

  const uploaded = await uploadVideoInChunks(
    compressedFile,
    'profile_video',
    (pct) => onProgress?.(60 + Math.round(pct * 0.4)),
    { fastMode: options?.fastMode ?? true }
  );
  return {
    url: uploaded.url,
    duration: Math.max(1, Math.min(MAX_PROFILE_VIDEO_SECONDS, Math.round(duration))),
    sizeBytes: compressedFile.size,
    mimeType: uploaded.mimeType,
  };
}

/**
 * Chat Video Validation & Upload:
 * - Supports videos up to 50 MB
 */
export async function processChatVideoFile(
  file: File,
  onProgress?: (percent: number) => void,
  options?: { fastMode?: boolean }
): Promise<{ url: string; sizeBytes: number; mimeType: string }> {
  if (file.size > MAX_CHAT_VIDEO_BYTES) {
    const fileMB = (file.size / (1024 * 1024)).toFixed(1);
    throw new Error(`Video rejected: ${fileMB} MB exceeds the 50 MB chat limit.`);
  }

  return uploadVideoInChunks(file, 'chat', onProgress, options);
}
