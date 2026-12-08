import { Platform } from 'react-native';

/** Matches bundled pdfjs-dist version in package.json — same build 16663cf used via CDN. */
const PDFJS_VERSION = '3.11.174';
const PDFJS_CDN = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDFJS_VERSION}`;

let urisPromise = null;

/**
 * pdf.js for in-app WebView readers.
 *
 * Bundled assets were shipped as .txt under file:// — Android WebView does not execute those
 * as script. CDN https:// (16663cf) is reliable on phones; PDF bytes still come from RN cache
 * or base64 embed, not from the CDN.
 */
export function getPdfJsAssetUris() {
  if (!urisPromise) {
    urisPromise = Promise.resolve({
      script: `${PDFJS_CDN}/pdf.min.js`,
      worker: `${PDFJS_CDN}/pdf.worker.min.js`,
      baseUrl: Platform.OS === 'web' ? 'https://lmsironlady.web.app/' : `${PDFJS_CDN}/`,
    });
  }
  return urisPromise;
}