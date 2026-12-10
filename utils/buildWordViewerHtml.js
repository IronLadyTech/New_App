/**
 * In-app Word (.docx) reader. The WebView downloads the file straight from Storage (page origin =
 * the file's own site, so the read is same-origin) and mammoth turns it into HTML on the phone.
 * Only the mammoth library comes from the CDN (pinned + integrity-checked); the document never
 * leaves the phone. Messages use the PDF reader's types so TaskDocumentScreen handles both.
 */
const MAMMOTH_SRC = 'https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.9.1/mammoth.browser.min.js';
const MAMMOTH_SRI = 'sha384-Dmql2RDFhRnFI5K9k2OlF+n+0KL1nR4scY5Akjy8jw8GEbmChSzpsB6Q4Mv+xF0L';

export function buildWordViewerHtml(docUrl) {
  const safeUrl = JSON.stringify(String(docUrl || '')).replace(/</g, '\\u003c');
  return `<!DOCTYPE html>
<html><head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=4">
<style>
  html, body { margin: 0; background: #F7F6E4; }
  #doc {
    margin: 12px; padding: 20px 18px; background: #fff; border-radius: 14px;
    box-shadow: 0 2px 10px rgba(17,55,68,0.08);
    font: 15px/1.55 -apple-system, Roboto, 'Segoe UI', sans-serif; color: #1B2B30;
    overflow-wrap: anywhere;
  }
  #doc h1, #doc h2, #doc h3 { line-height: 1.3; margin: 1.1em 0 0.5em; }
  #doc h1 { font-size: 21px; } #doc h2 { font-size: 18px; } #doc h3 { font-size: 16px; }
  #doc p { margin: 0 0 0.75em; }
  #doc table { border-collapse: collapse; width: 100%; margin: 0.6em 0 1em; font-size: 13px; }
  #doc td, #doc th { border: 1px solid #D9D5C7; padding: 6px; vertical-align: top; }
  #doc img { max-width: 100%; height: auto; }
  #doc ul, #doc ol { padding-left: 1.3em; }
</style>
<script src="${MAMMOTH_SRC}" integrity="${MAMMOTH_SRI}" crossorigin="anonymous"></script>
</head><body>
<div id="doc"></div>
<script>
  function post(m) { try { window.ReactNativeWebView.postMessage(JSON.stringify(m)); } catch (e) {} }
  function fail(msg) { post({ type: 'pdf-error', message: String(msg || 'viewer') }); }
  (function start(tries) {
    if (typeof mammoth === 'undefined') {
      if (tries > 250) return fail('Could not load the Word reader. Check your connection.');
      return setTimeout(function () { start(tries + 1); }, 40);
    }
    fetch(${safeUrl})
      .then(function (r) {
        if (!r.ok) throw new Error(r.status === 403 || r.status === 404 ? 'This file is no longer stored.' : 'HTTP ' + r.status);
        return r.arrayBuffer();
      })
      .then(function (buf) { return mammoth.convertToHtml({ arrayBuffer: buf }); })
      .then(function (res) {
        var html = res && res.value ? res.value : '';
        var doc = document.getElementById('doc');
        doc.innerHTML = html || '<p>This document is empty.</p>';
        // Links inside a document stay plain text unless they are ordinary web links.
        Array.prototype.forEach.call(doc.querySelectorAll('a[href]'), function (a) {
          if (!/^https?:/i.test(a.getAttribute('href') || '')) a.removeAttribute('href');
        });
        post({ type: 'pdf-ready' });
      })
      .catch(function (e) { fail(e && e.message); });
  })(0);
</script>
</body></html>`;
}
