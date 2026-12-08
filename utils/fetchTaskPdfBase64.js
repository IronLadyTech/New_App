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

function pdfLog(stage, detail) {
  console.log(`[pdf] ${stage}${detail ? ` ${detail}` : ''}`);
}

// The app's fetch goes through Expo NativeRequest.start, which rejects on this phone:
// the URL argument cannot be cast to java.net.URL. XMLHttpRequest uses the other network stack.
function readUrlBytes(url) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('GET', String(url));
    xhr.responseType = 'arraybuffer';
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300 && xhr.response) resolve(xhr.response);
      else reject(new Error(`HTTP ${xhr.status || 0}`));
    };
    xhr.onerror = () => reject(new Error('network'));
    xhr.send();
  });
}

async function downloadPdfToCache(url, dest) {
  pdfLog('download started', url);
  try {
    const result = await FileSystem.downloadAsync(url, dest);
    if (result.status === 200 && (await headIsPdfFile(dest))) {
      const info = await FileSystem.getInfoAsync(dest);
      pdfLog('download completed', `status=${result.status} bytes=${info.size ?? '?'} path=${result.uri || dest}`);
      return result.uri || dest;
    }
    pdfLog('download rejected', `status=${result?.status} header-not-pdf`);
    await FileSystem.deleteAsync(dest, { idempotent: true });
  } catch (error) {
    pdfLog('download error', error?.message || 'downloadAsync failed');
  }

  const buffer = await readUrlBytes(url);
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
  pdfLog('local file', `exists=${info.exists} bytes=${info.size ?? 0} path=${info.uri || dest}`);
  if (info.exists) {
    try {
      if (await headIsPdfFile(dest)) {
        pdfLog('pdf header', 'valid %PDF');
        return FileSystem.readAsStringAsync(dest, { encoding: FileSystem.EncodingType.Base64 });
      }
      pdfLog('pdf header', 'invalid — redownload');
      await FileSystem.deleteAsync(dest, { idempotent: true });
    } catch {
      await FileSystem.deleteAsync(dest, { idempotent: true });
    }
  }

  await downloadPdfToCache(url, dest);
  const saved = await FileSystem.getInfoAsync(dest);
  if (!saved.exists || !(await headIsPdfFile(dest))) {
    pdfLog('pdf header', 'invalid after download');
    throw new Error('not_pdf');
  }
  pdfLog('pdf header', `valid %PDF bytes=${saved.size ?? '?'}`);
  return FileSystem.readAsStringAsync(dest, { encoding: FileSystem.EncodingType.Base64 });
}

/** Download and validate a PDF without reading the whole file into JavaScript. */
export async function ensureTaskPdfCached(url) {
  if (!FileSystem.cacheDirectory) throw new Error('no_cache');
  const dest = cachePathFor(url);
  if (prefetching.has(url)) await prefetching.get(url);

  let info = await FileSystem.getInfoAsync(dest);
  pdfLog('local file', `exists=${info.exists} bytes=${info.size ?? 0} path=${info.uri || dest}`);
  if (info.exists) {
    if (!(await headIsPdfFile(dest))) {
      pdfLog('pdf header', 'invalid — redownload');
      await FileSystem.deleteAsync(dest, { idempotent: true });
      info = { exists: false };
    }
  }
  if (!info.exists) {
    await downloadPdfToCache(url, dest);
    info = await FileSystem.getInfoAsync(dest);
  }
  if (!info.exists || !(await headIsPdfFile(dest)) || !info.size) {
    pdfLog('pdf header', 'invalid after download');
    throw new Error('not_pdf');
  }
  pdfLog('pdf header', `valid %PDF bytes=${info.size}`);
  return { path: dest, size: info.size };
}

export function readPdfChunkBase64(path, position, length) {
  return FileSystem.readAsStringAsync(path, {
    encoding: FileSystem.EncodingType.Base64,
    position,
    length,
  });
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
  const buffer = await readUrlBytes(url);
  const b64 = arrayBufferToBase64(buffer);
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