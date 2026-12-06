/**
 * In-app PDF reader — same idea as new_lms LessonDocument.
 * pdf.js draws onto canvas inside the WebView (bundled assets, not CDN).
 *
 * @param {{ script: string, worker: string }} pdfAssets from getPdfJsAssetUris()
 */

function escapeJsString(value) {
  return String(value || '')
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/</g, '\\u003c');
}

function escapeHtmlAttr(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;');
}

function pdfHead(pdfAssets) {
  const src = escapeHtmlAttr(pdfAssets?.script);
  return `<script src="${src}"></script>`;
}

function pdfWorkerInit(pdfAssets) {
  return `pdfjsLib.GlobalWorkerOptions.workerSrc = '${escapeJsString(pdfAssets?.worker)}';`;
}

/**
 * pdf.js opens a cached file:// or https URL inside the WebView.
 */
export function buildPdfViewerHtmlFromUrl(pdfUrl, pages, label = 'Document', pdfAssets) {
  const pagesJson = JSON.stringify(pages?.length ? pages : null);
  const safeLabel = escapeJsString(label);
  const safeUrl = escapeJsString(pdfUrl);
  const workerInit = pdfWorkerInit(pdfAssets);

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=5, user-scalable=yes" />
<style>
  * { box-sizing: border-box; }
  body { margin: 0; padding: 12px 12px 28px; background: #F7F6E4; }
  #status { padding: 40px 16px; text-align: center; color: #4A463D; font: 15px/1.4 -apple-system, BlinkMacSystemFont, sans-serif; }
  #err { display: none; padding: 24px 16px; color: #113744; text-align: center; font: 15px/1.4 -apple-system, BlinkMacSystemFont, sans-serif; }
  canvas { display: block; width: 100%; height: auto; margin: 0 auto 14px; background: #fff; border-radius: 10px; box-shadow: 0 2px 10px rgba(17,55,68,0.08); }
</style>
${pdfHead(pdfAssets)}
</head>
<body>
<div id="status">Loading document…</div>
<div id="err"></div>
<div id="pages"></div>
<script>
  var label = '${safeLabel}';
  var filterPages = ${pagesJson};
  var pdfUrl = '${safeUrl}';

  function notifyReady() {
    try {
      window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'pdf-ready' }));
    } catch (e) {}
  }
  function notifyError() {
    try {
      window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'pdf-error' }));
    } catch (e) {}
  }

  var notified = false;
  function renderPage(pdf, num, root) {
    return pdf.getPage(num).then(function(page) {
      var canvas = document.createElement('canvas');
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', label + ' — page ' + num + ' of ' + pdf.numPages);
      root.appendChild(canvas);
      var pad = 24;
      var w = Math.max((document.body.clientWidth || window.innerWidth) - pad, 280);
      var base = page.getViewport({ scale: 1 });
      var dpr = Math.min(window.devicePixelRatio || 1, pdf.numPages <= 3 ? 3 : 1.5);
      var vp = page.getViewport({ scale: (w / base.width) * dpr });
      canvas.width = Math.floor(vp.width);
      canvas.height = Math.floor(vp.height);
      canvas.style.width = Math.floor(vp.width / dpr) + 'px';
      canvas.style.height = Math.floor(vp.height / dpr) + 'px';
      return page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise.then(function() {
        if (!notified) {
          notified = true;
          document.getElementById('status').style.display = 'none';
          notifyReady();
        }
      });
    });
  }

  function startLoad() {
    ${workerInit}
    pdfjsLib.getDocument({ url: pdfUrl, withCredentials: false, disableAutoFetch: false }).promise.then(function(pdf) {
      var nums = filterPages && filterPages.length
        ? filterPages.filter(function(n) { return n >= 1 && n <= pdf.numPages; })
        : Array.from({ length: pdf.numPages }, function(_, i) { return i + 1; });
      var root = document.getElementById('pages');
      var chain = Promise.resolve();
      nums.forEach(function(num) {
        chain = chain.then(function() { return renderPage(pdf, num, root); });
      });
      return chain;
    }).catch(function() {
      document.getElementById('status').style.display = 'none';
      var err = document.getElementById('err');
      err.style.display = 'block';
      err.textContent = 'This document could not be displayed. Check your connection and try again.';
      notifyError();
    });
  }

  (function waitPdfJs() {
    if (typeof pdfjsLib !== 'undefined') {
      startLoad();
    } else {
      setTimeout(waitPdfJs, 40);
    }
  })();
</script>
</body>
</html>`;
}

export function buildPdfViewerHtml(base64, pages, label = 'Document', pdfAssets) {
  const pagesJson = JSON.stringify(pages?.length ? pages : null);
  const safeLabel = escapeJsString(label);
  const safeB64 = escapeJsString(base64);
  const workerInit = pdfWorkerInit(pdfAssets);

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=5, user-scalable=yes" />
<style>
  * { box-sizing: border-box; }
  body { margin: 0; padding: 12px 12px 28px; background: #F7F6E4; }
  #status { padding: 40px 16px; text-align: center; color: #4A463D; font: 15px/1.4 -apple-system, BlinkMacSystemFont, sans-serif; }
  #err { display: none; padding: 24px 16px; color: #113744; text-align: center; font: 15px/1.4 -apple-system, BlinkMacSystemFont, sans-serif; }
  canvas { display: block; width: 100%; height: auto; margin: 0 auto 14px; background: #fff; border-radius: 10px; box-shadow: 0 2px 10px rgba(17,55,68,0.08); }
</style>
${pdfHead(pdfAssets)}
</head>
<body>
<div id="status">Loading document…</div>
<div id="err"></div>
<div id="pages"></div>
<script>
  var label = '${safeLabel}';
  var filterPages = ${pagesJson};

  function run() {
    ${workerInit}
    var raw = atob('${safeB64}');
    var bytes = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);

    pdfjsLib.getDocument({ data: bytes }).promise.then(function(pdf) {
      document.getElementById('status').style.display = 'none';
      var nums = filterPages && filterPages.length
        ? filterPages.filter(function(n) { return n >= 1 && n <= pdf.numPages; })
        : Array.from({ length: pdf.numPages }, function(_, i) { return i + 1; });
      var root = document.getElementById('pages');
      var canvases = nums.map(function(num) {
        var c = document.createElement('canvas');
        c.setAttribute('role', 'img');
        c.setAttribute('aria-label', label + ' — page ' + num + ' of ' + pdf.numPages);
        root.appendChild(c);
        return c;
      });
      var chain = Promise.resolve();
      nums.forEach(function(num, i) {
        chain = chain.then(function() {
          return pdf.getPage(num).then(function(page) {
            var canvas = canvases[i];
            var pad = 24;
            var w = Math.max((document.body.clientWidth || window.innerWidth) - pad, 280);
            var base = page.getViewport({ scale: 1 });
            var dpr = Math.min(window.devicePixelRatio || 1, pdf.numPages <= 3 ? 3 : 1.5);
            var vp = page.getViewport({ scale: (w / base.width) * dpr });
            canvas.width = Math.floor(vp.width);
            canvas.height = Math.floor(vp.height);
            canvas.style.width = Math.floor(vp.width / dpr) + 'px';
            canvas.style.height = Math.floor(vp.height / dpr) + 'px';
            return page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise.then(function() {
              if (i === 0) {
                try {
                  window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'pdf-ready' }));
                } catch (e) {}
              }
            });
          });
        });
      });
      return chain;
    }).catch(function() {
      document.getElementById('status').style.display = 'none';
      var err = document.getElementById('err');
      err.style.display = 'block';
      err.textContent = 'This document could not be displayed. Check your connection and try again.';
      try {
        window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'pdf-error' }));
      } catch (e2) {}
    });
  }

  (function waitPdfJs() {
    if (typeof pdfjsLib !== 'undefined') run();
    else setTimeout(waitPdfJs, 40);
  })();
</script>
</body>
</html>`;
}

/** Large PDFs: RN injects base64 in chunks after shell-ready (avoids oversized HTML strings). */
export function buildPdfViewerHtmlShell(pages, label = 'Document', pdfAssets) {
  const pagesJson = JSON.stringify(pages?.length ? pages : null);
  const safeLabel = escapeJsString(label);
  const workerInit = pdfWorkerInit(pdfAssets);

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=5, user-scalable=yes" />
<style>
  * { box-sizing: border-box; }
  body { margin: 0; padding: 12px 12px 28px; background: #F7F6E4; }
  #status { padding: 40px 16px; text-align: center; color: #4A463D; font: 15px/1.4 -apple-system, BlinkMacSystemFont, sans-serif; }
  #err { display: none; padding: 24px 16px; color: #113744; text-align: center; font: 15px/1.4 -apple-system, BlinkMacSystemFont, sans-serif; }
  canvas { display: block; width: 100%; height: auto; margin: 0 auto 14px; background: #fff; border-radius: 10px; box-shadow: 0 2px 10px rgba(17,55,68,0.08); }
</style>
${pdfHead(pdfAssets)}
</head>
<body>
<div id="status">Loading document…</div>
<div id="err"></div>
<div id="pages"></div>
<script>
  function notifyShellReady() {
    try {
      window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'pdf-shell-ready' }));
    } catch (e) {}
  }
  (function waitPdfJs() {
    if (typeof pdfjsLib !== 'undefined') {
      ${workerInit}
      notifyShellReady();
    } else {
      setTimeout(waitPdfJs, 40);
    }
  })();
  var label = '${safeLabel}';
  var filterPages = ${pagesJson};
  window.__pdfB64 = '';

  window.__renderPdfFromB64 = function() {
    if (typeof pdfjsLib === 'undefined') {
      setTimeout(function() { window.__renderPdfFromB64 && window.__renderPdfFromB64(); }, 40);
      return;
    }
    try {
      var raw = atob(window.__pdfB64 || '');
      var bytes = new Uint8Array(raw.length);
      for (var i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
      return pdfjsLib.getDocument({ data: bytes }).promise.then(function(pdf) {
        document.getElementById('status').style.display = 'none';
        var nums = filterPages && filterPages.length
          ? filterPages.filter(function(n) { return n >= 1 && n <= pdf.numPages; })
          : Array.from({ length: pdf.numPages }, function(_, i) { return i + 1; });
        var root = document.getElementById('pages');
        var chain = Promise.resolve();
        nums.forEach(function(num) {
          chain = chain.then(function() {
            return pdf.getPage(num).then(function(page) {
              var canvas = document.createElement('canvas');
              canvas.setAttribute('role', 'img');
              canvas.setAttribute('aria-label', label + ' — page ' + num + ' of ' + pdf.numPages);
              root.appendChild(canvas);
              var pad = 24;
              var w = Math.max((document.body.clientWidth || window.innerWidth) - pad, 280);
              var base = page.getViewport({ scale: 1 });
              var dpr = Math.min(window.devicePixelRatio || 1, pdf.numPages <= 3 ? 3 : 1.5);
              var vp = page.getViewport({ scale: (w / base.width) * dpr });
              canvas.width = Math.floor(vp.width);
              canvas.height = Math.floor(vp.height);
              canvas.style.width = Math.floor(vp.width / dpr) + 'px';
              canvas.style.height = Math.floor(vp.height / dpr) + 'px';
              return page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise.then(function() {
                if (num === nums[0]) {
                  try {
                    window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'pdf-ready' }));
                  } catch (e) {}
                }
              });
            });
          });
        });
        return chain;
      }).catch(function() {
        document.getElementById('status').style.display = 'none';
        var err = document.getElementById('err');
        err.style.display = 'block';
        err.textContent = 'This document could not be displayed. Check your connection and try again.';
        try {
          window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'pdf-error' }));
        } catch (e2) {}
      });
    } catch (e) {
      try {
        window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'pdf-error' }));
      } catch (e2) {}
    }
  };
</script>
</body>
</html>`;
}

const LARGE_PDF_B64_CHARS = 200_000;

export function pdfNeedsChunkedInject(base64) {
  return String(base64 || '').length > LARGE_PDF_B64_CHARS;
}