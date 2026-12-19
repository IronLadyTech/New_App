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
  const src = escapeHtmlAttr(pdfAssets?.script || pdfAssets?.scriptUri || '');
  const worker = escapeHtmlAttr(pdfAssets?.worker || pdfAssets?.workerUri || '');
  if (!src) return '';
  // The worker script must load in the page. A separate Worker hangs in Android
  // WebView (blob / null origin), so getDocument never finishes and the page stays blank.
  const workerTag = worker ? `<script src="${worker}"></script>` : '';
  return `<script src="${src}"></script>${workerTag}`;
}

function pdfWorkerInit(pdfAssets) {
  const worker = pdfAssets?.worker || pdfAssets?.workerUri || '';
  return `pdfjsLib.GlobalWorkerOptions.workerSrc = '${escapeJsString(worker)}';`;
}

function waitPdfJsBoot(onReady, onTimeout) {
  return `
  var __pdfJsAttempts = 0;
  (function waitPdfJs() {
    if (typeof pdfjsLib !== 'undefined') {
      ${onReady}
    } else if (++__pdfJsAttempts > 250) {
      ${onTimeout}
    } else {
      setTimeout(waitPdfJs, 40);
    }
  })();`;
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
  canvas { display: block; max-width: 100%; height: auto; margin: 0 auto 14px; background: #fff; border-radius: 10px; box-shadow: 0 2px 10px rgba(17,55,68,0.08); }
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
  function notifyError(message) {
    try {
      window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify({
        type: 'pdf-error',
        message: String(message || 'viewer')
      }));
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
      var dpr = Math.max(window.devicePixelRatio || 1, 2);
      dpr = Math.min(dpr, pdf.numPages > 8 ? 2.5 : 3);
      var vp = page.getViewport({ scale: (w / base.width) * dpr });
      canvas.width = Math.floor(vp.width);
      canvas.height = Math.floor(vp.height);
      canvas.style.width = Math.floor(vp.width / dpr) + 'px';
      canvas.style.height = Math.floor(vp.height / dpr) + 'px';
      var ctx = canvas.getContext('2d', { alpha: false });
      return page.render({ canvasContext: ctx, viewport: vp }).promise.then(function() {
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
    setTimeout(function() {
      if (!notified) notifyError('render timed out');
    }, 25000);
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
    }).catch(function(err) {
      document.getElementById('status').style.display = 'none';
      var errBox = document.getElementById('err');
      errBox.style.display = 'block';
      errBox.textContent = 'This document could not be displayed. Check your connection and try again.';
      notifyError(err && (err.message || err));
    });
  }

  ${waitPdfJsBoot('startLoad();', "notifyError('pdfjs missing');")}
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
  canvas { display: block; max-width: 100%; height: auto; margin: 0 auto 14px; background: #fff; border-radius: 10px; box-shadow: 0 2px 10px rgba(17,55,68,0.08); }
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
    try {
      window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'pdf-log', stage: 'pdfjs init' }));
    } catch (e) {}
    var raw = atob('${safeB64}');
    var bytes = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);

    pdfjsLib.getDocument({ data: bytes, isEvalSupported: false }).promise.then(function(pdf) {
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
            var dpr = Math.max(window.devicePixelRatio || 1, 2);
            dpr = Math.min(dpr, pdf.numPages > 8 ? 2.5 : 3);
            var vp = page.getViewport({ scale: (w / base.width) * dpr });
            canvas.width = Math.floor(vp.width);
            canvas.height = Math.floor(vp.height);
            canvas.style.width = Math.floor(vp.width / dpr) + 'px';
            canvas.style.height = Math.floor(vp.height / dpr) + 'px';
            var ctx = canvas.getContext('2d', { alpha: false });
            return page.render({ canvasContext: ctx, viewport: vp }).promise.then(function() {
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
    }).catch(function(err) {
      document.getElementById('status').style.display = 'none';
      var errBox = document.getElementById('err');
      errBox.style.display = 'block';
      errBox.textContent = 'This document could not be displayed. Check your connection and try again.';
      try {
        window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'pdf-error',
          message: String(err && (err.message || err) || 'render failed')
        }));
      } catch (e2) {}
    });
  }

  ${waitPdfJsBoot(
    'run();',
    "try { window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'pdf-error' })); } catch (e2) {}"
  )}
</script>
</body>
</html>`;
}

/**
 * Phone reader shell. The PDF stays on disk. React Native reads it in small slices and
 * the page acknowledges each one, so a large file never crosses into the WebView as one string.
 */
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
  canvas { display: block; max-width: 100%; height: auto; margin: 0 auto 14px; background: #fff; border-radius: 10px; box-shadow: 0 2px 10px rgba(17,55,68,0.08); }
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
  window.__pdfParts = [];
  function post(msg) {
    try { window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify(msg)); } catch (e) {}
  }
  window.__pdfAppend = function(index, b64) {
    try {
      if (!window.__pdfParts[index]) {
        var raw = atob(b64);
        var chunk = new Uint8Array(raw.length);
        for (var i = 0; i < raw.length; i++) chunk[i] = raw.charCodeAt(i);
        window.__pdfParts[index] = chunk;
      }
      post({ type: 'pdf-chunk-ack', n: index + 1, bytes: window.__pdfParts[index].length });
    } catch (e) {
      post({ type: 'pdf-error', message: String(e && e.message || e) });
    }
  };
  window.__pdfRender = function() {
    if (typeof pdfjsLib === 'undefined') {
      window.__pdfWait = (window.__pdfWait || 0) + 1;
      if (window.__pdfWait > 150) {
        post({ type: 'pdf-error', message: 'pdfjs missing' });
        return;
      }
      setTimeout(function() { window.__pdfRender && window.__pdfRender(); }, 40);
      return;
    }
    try {
      post({ type: 'pdf-log', stage: 'pdfjs ready mainWorker=' + (window.pdfjsWorker && window.pdfjsWorker.WorkerMessageHandler ? 'yes' : 'no') });
      var total = 0;
      var count = window.__pdfParts.length;
      for (var i = 0; i < count; i++) {
        if (!window.__pdfParts[i]) throw new Error('missing pdf chunk');
        total += window.__pdfParts[i].length;
      }
      var bytes = new Uint8Array(total);
      var offset = 0;
      for (var j = 0; j < window.__pdfParts.length; j++) {
        bytes.set(window.__pdfParts[j], offset);
        offset += window.__pdfParts[j].length;
      }
      window.__pdfParts = [];
      post({ type: 'pdf-log', stage: 'pdfjs render bytes=' + bytes.length });
      ${workerInit}
      var renderTimer = setTimeout(function() {
        post({ type: 'pdf-error', message: 'render timed out' });
      }, 20000);
      pdfjsLib.getDocument({ data: bytes, isEvalSupported: false }).promise.then(function(pdf) {
        clearTimeout(renderTimer);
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
              var dpr = Math.max(window.devicePixelRatio || 1, 2);
              dpr = Math.min(dpr, pdf.numPages > 8 ? 2.5 : 3);
              var vp = page.getViewport({ scale: (w / base.width) * dpr });
              canvas.width = Math.floor(vp.width);
              canvas.height = Math.floor(vp.height);
              canvas.style.width = Math.floor(vp.width / dpr) + 'px';
              canvas.style.height = Math.floor(vp.height / dpr) + 'px';
              var ctx = canvas.getContext('2d', { alpha: false });
              return page.render({ canvasContext: ctx, viewport: vp }).promise.then(function() {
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
      }).catch(function(err) {
        clearTimeout(renderTimer);
        document.getElementById('status').style.display = 'none';
        var errBox = document.getElementById('err');
        errBox.style.display = 'block';
        errBox.textContent = 'This document could not be displayed. Check your connection and try again.';
        post({ type: 'pdf-error', message: String(err && (err.message || err) || 'render failed') });
      });
    } catch (e) {
      post({ type: 'pdf-error', message: String(e && e.message || e) });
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