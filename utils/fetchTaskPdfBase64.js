// The legacy API lives under /legacy since Expo SDK 54: imported from the package root these
// calls throw at run time, so every in-app PDF failed ("Could not load this document").
import * as FileSystem from 'expo-file-system/legacy';
import { arrayBufferToBase64 } from './arrayBufferToBase64';

function cachePathFor(url) {
  const slug = encodeURIComponent(String(url)).replace(/%/g, '_').slice(0, 96);
  return `${FileSystem.cacheDirectory}task-pdf-${slug}.pdf`;
}

async function headIsPdfFile(path) {
  const head = await FileSystem.readAsStringAsync(path, {
    encoding: FileSystem.EncodingType.Base64,
    length: 8,
    position: 0,
  });
  return String(head || '').startsWith('JVBERi');
}

async function writePdfBytesToCache(dest, buffer) {
  const b64 = arrayBufferToBase64(buffer);
  if (!b64.startsWith('JVBERi')) throw new Error('not_pdf');
  await FileSystem.writeAsStringAsync(dest, b64, { encoding: FileSystem.EncodingType.Base64 });
  return b64;
}

async function downloadPdfToCache(url, dest) {
  try {
    const result = await FileSystem.downloadAsync(url, dest);
    if (result.status === 200 && (await headIsPdfFile(dest))) {
      return result.uri || dest;
    }
    await FileSystem.deleteAsync(dest, { idempotent: true });
  } catch {
  }

  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buffer = await res.arrayBuffer();
  await writePdfBytesToCache(dest, buffer);
  return dest;
}

/** Returns false when the host serves HTML (missing file) instead of a PDF. */
export async function remoteUrlIsPdf(url) {
  try {
    const res = await fetch(url, { method: 'HEAD' });
    if (!res.ok) return false;
    const ct = String(res.headers.get('content-type') || '').toLowerCase();
    return ct.includes('pdf');
  } catch {
    return false;
  }
}

export async function fetchTaskPdfBase64(url) {
  if (!FileSystem.cacheDirectory) {
    return fetchTaskPdfBase64ViaFetch(url);
  }

  const dest = cachePathFor(url);
  if (prefetching.has(url)) await prefetching.get(url);

  const info = await FileSystem.getInfoAsync(dest);
  if (info.exists) {
    try {
      if (await headIsPdfFile(dest)) {
        return FileSystem.readAsStringAsync(dest, { encoding: FileSystem.EncodingType.Base64 });
      }
      await FileSystem.deleteAsync(dest, { idempotent: true });
    } catch {
      await FileSystem.deleteAsync(dest, { idempotent: true });
    }
  }

  await downloadPdfToCache(url, dest);
  return FileSystem.readAsStringAsync(dest, { encoding: FileSystem.EncodingType.Base64 });
}

/** Cached file:// URI for WebView native PDF rendering (Android). */
export async function fetchTaskPdfFileUri(url) {
  if (!FileSystem.cacheDirectory) return null;
  await fetchTaskPdfBase64(url);
  const dest = cachePathFor(url);
  const info = await FileSystem.getInfoAsync(dest);
  if (!info.exists) return null;
  return info.uri || (dest.startsWith('file://') ? dest : `file://${dest}`);
}

/** Web and fallback path without FileSystem. */
export async function fetchTaskPdfBase64ViaFetch(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const ct = String(res.headers.get('content-type') || '').toLowerCase();
  const buffer = await res.arrayBuffer();
  const b64 = arrayBufferToBase64(buffer);
  if (!ct.includes('pdf') && !b64.startsWith('JVBERi')) throw new Error('not_pdf');
  if (!b64.startsWith('JVBERi')) throw new Error('not_pdf');
  return b64;
}

const prefetching = new Map();

export function prefetchTaskPdf(url) {
  if (!url || !/^https?:\/\//i.test(String(url)) || !FileSystem.cacheDirectory) return Promise.resolve();
  if (prefetching.has(url)) return prefetching.get(url);
  const job = downloadPdfToCache(url, cachePathFor(url))
    .catch(() => {})
    .finally(() => prefetching.delete(url));
  prefetching.set(url, job);
  return job;
}