const IRON_LADY_DOC_HOSTS = ['lmsironlady.web.app', 'lmsironlady-app.web.app'];
const CMS_STORAGE_HOSTS = ['firebasestorage.googleapis.com', 'storage.googleapis.com'];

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

function isCmsHostedFileUrl(url) {
  const lower = String(url || '').toLowerCase();
  if (!CMS_STORAGE_HOSTS.some((h) => lower.includes(h))) return false;
  return lower.includes('/cms/') || lower.includes('%2fcms%2f');
}

function isLocalCachedPdfUrl(url) {
  const lower = String(url || '').toLowerCase();
  return lower.startsWith('file://') && lower.includes('task-pdf');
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
  if (isLocalCachedPdfUrl(url)) return true;
  if (isCmsHostedFileUrl(url)) {
    if (cmsType === 'file' && urlLooksLikePdf(url)) return true;
    try {
      const path = decodeURIComponent(new URL(String(url)).pathname || '');
      if (/\.pdf/i.test(path)) return true;
    } catch {
      /* ignore */
    }
    if (mime.includes('pdf')) return true;
  }
  return false;
}

/** A Word .docx file (by its name in the URL, or its MIME type) — readable in the app. */
export function isWordDocx(url, options = {}) {
  const mime = String(options.mimeType || '').toLowerCase();
  if (mime.includes('wordprocessingml')) return true;
  let path = String(url || '');
  try {
    path = decodeURIComponent(path.split('?')[0]);
  } catch {
    /* keep raw */
  }
  return /\.docx$/i.test(path);
}

export function isPdfDocument(url) {
  return urlLooksLikePdf(url);
}

function pathLeafName(url) {
  const raw = String(url || '').trim();
  if (!raw) return '';
  try {
    const path = decodeURIComponent(new URL(raw).pathname || '');
    return path.split('/').filter(Boolean).pop() || '';
  } catch {
    return raw.split(/[#?]/)[0].split('/').filter(Boolean).pop() || '';
  }
}

/** Canonical path (host + pathname) for exact URL dedupe. */
export function documentPathKey(url) {
  try {
    const u = new URL(String(url).trim());
    return `${u.origin}${decodeURIComponent(u.pathname)}`.replace(/\/$/, '').toLowerCase();
  } catch {
    return String(url || '')
      .trim()
      .split(/[#?]/)[0]
      .toLowerCase();
  }
}

/**
 * Same PDF on LMS templates and in CMS Storage often differs only by host or upload prefix
 * (e.g. 1709123456_a-game-table.pdf vs a-game-table.pdf).
 */
export function pdfBasenameDedupeKey(url) {
  const leaf = decodeURIComponent(pathLeafName(url)).toLowerCase();
  if (!/\.pdf$/i.test(leaf)) return '';
  return leaf.replace(/^\d+_/, '');
}

/** True when two URLs point at the same PDF asset for Batch materials. */
export function isSameDocumentAsset(a, b) {
  if (!a || !b) return false;
  if (documentPathKey(a) === documentPathKey(b)) return true;
  const pa = pdfBasenameDedupeKey(a);
  const pb = pdfBasenameDedupeKey(b);
  return Boolean(pa && pb && pa === pb);
}