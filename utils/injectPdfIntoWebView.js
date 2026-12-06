const CHUNK = 45_000;

export async function injectPdfBase64IntoWebView(webView, base64) {
  if (!webView?.injectJavaScript || !base64) return;
  await webView.injectJavaScript(`window.__pdfB64='';true;`);
  const text = String(base64);
  for (let i = 0; i < text.length; i += CHUNK) {
    const slice = text.slice(i, i + CHUNK);
    await webView.injectJavaScript(`window.__pdfB64+=${JSON.stringify(slice)};true;`);
  }
  await webView.injectJavaScript(`window.__renderPdfFromB64&&window.__renderPdfFromB64();true;`);
}