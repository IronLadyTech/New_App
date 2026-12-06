import { Asset } from 'expo-asset';

/** Bundled pdf.js (no CDN) — required for in-app PDF WebView on phones. */
const PDF_MAIN = require('../assets/pdfjs/pdf.min.txt');
const PDF_WORKER = require('../assets/pdfjs/pdf.worker.min.txt');

let urisPromise = null;

export function getPdfJsAssetUris() {
  if (!urisPromise) {
    urisPromise = (async () => {
      const main = Asset.fromModule(PDF_MAIN);
      const worker = Asset.fromModule(PDF_WORKER);
      await Promise.all([main.downloadAsync(), worker.downloadAsync()]);
      const script = main.localUri;
      const workerSrc = worker.localUri;
      const baseUrl =
        script?.includes('/') ? script.slice(0, script.lastIndexOf('/') + 1) : 'file:///';
      return { script, worker: workerSrc, baseUrl };
    })();
  }
  return urisPromise;
}