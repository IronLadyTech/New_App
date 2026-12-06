const IRON_LADY_DOC_HOSTS = ['lmsironlady.web.app', 'lmsironlady-app.web.app'];

/** True when the URL path (or string) clearly points at a PDF, including ?query on Firebase. */
export function urlLooksLikePdf(url) {
  const raw = String(url || '').trim();
  if (!raw) return false;
  try {
    const u = new URL(raw);
    const path = decodeURIComponent(u.pathname || '');
    if (/\.pdf$/i.test(path)) return true;
    // Firebase Storage: .../o/folder%2Ffile.pdf
    if (/\.pdf/i.test(path)) return true;
  } catch {
    // fall through
  }
  return /\.pdf(\?|#|$)/i.test(raw);
}

function isIronLadyTemplateUrl(url) {
  const lower = String(url || '').toLowerCase();
  return IRON_LADY_DOC_HOSTS.some((h) => lower.includes(h)) && lower.includes('/templates/');
}

/**
 * Open inside TaskDocument (in-app WebView reader), not Chrome / external app.
 * @param {{ cmsType?: string, mimeType?: string }} [options]
 */
export function isInAppDocument(url, options = {}) {
  if (!url) return false;
  const cmsType = String(options.cmsType || '').toLowerCase();
  if (cmsType === 'pdf') return true;
  const mime = String(options.mimeType || '').toLowerCase();
  if (mime.includes('pdf')) return true;
  if (urlLooksLikePdf(url)) return true;
  if (isIronLadyTemplateUrl(url)) return true;
  return false;
}

export function isPdfDocument(url) {
  return urlLooksLikePdf(url);
}