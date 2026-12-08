const CHUNK = 45_000;

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** injectJavaScript has no completion callback — space chunks so the bridge can keep up. */
export async function injectPdfBase64IntoWebView(webView, base64) {
  if (!webView?.injectJavaScript || !base64) return;
  webView.injectJavaScript(`window.__pdfB64='';true;`);
  await delay(32);
  const text = String(base64);
  for (let i = 0; i < text.length; i += CHUNK) {
    const slice = text.slice(i, i + CHUNK);
    webView.injectJavaScript(`window.__pdfB64+=${JSON.stringify(slice)};true;`);
    await delay(24);
  }
  await delay(200);
  webView.injectJavaScript(`window.__renderPdfFromB64&&window.__renderPdfFromB64();true;`);
}