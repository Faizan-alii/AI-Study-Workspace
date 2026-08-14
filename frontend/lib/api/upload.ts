import { StudyDocument } from '@/types';
import { ApiError } from './client';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

/**
 * fetch() has no upload progress API, so the drag-and-drop uploader uses
 * XMLHttpRequest here specifically to drive the progress bar shown while
 * the file is transferring to the server (before async ingestion even
 * starts).
 */
export function uploadWithProgress(
  file: File,
  title: string | undefined,
  onProgress: (percent: number) => void,
): { promise: Promise<StudyDocument>; cancel: () => void } {
  const xhr = new XMLHttpRequest();
  const form = new FormData();
  form.append('file', file);
  if (title) form.append('title', title);

  const promise = new Promise<StudyDocument>((resolve, reject) => {
    xhr.upload.addEventListener('progress', (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    });
    xhr.addEventListener('load', () => {
      try {
        const payload = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(payload as StudyDocument);
        } else {
          reject(new ApiError(payload?.message ?? 'Upload failed.', xhr.status, payload?.code ?? 'ERROR'));
        }
      } catch {
        reject(new ApiError('Upload failed. Please try again.', xhr.status, 'ERROR'));
      }
    });
    xhr.addEventListener('error', () => reject(new ApiError('Upload failed. Check your connection.', 0, 'NETWORK')));
    xhr.addEventListener('abort', () => reject(new ApiError('Upload cancelled.', 0, 'CANCELLED')));

    xhr.open('POST', `${API_URL}/documents/upload`);
    xhr.send(form);
  });

  return { promise, cancel: () => xhr.abort() };
}
