import {
  documentPathKey,
  isInAppDocument,
  isSameDocumentAsset,
  pdfBasenameDedupeKey,
  urlLooksLikePdf,
} from './taskDocumentUri';
import { isBatchCalendarMaterial, shouldDropCmsMaterialLink } from './taskMaterialFilters';
import { isRetiredDocLink } from './mergeProgramTaskCatalog';

export function normalizeCmsMaterialLink(row) {
  if (!row?.url) return null;
  const cmsTypeRaw = String(row.cmsType || row.type || '').toLowerCase();
  const mimeType = String(row.mimeType || '').trim() || (cmsTypeRaw === 'pdf' ? 'application/pdf' : '');
  let cmsType =
    cmsTypeRaw === 'pdf' || mimeType.toLowerCase().includes('pdf') ? 'pdf' : cmsTypeRaw || 'file';
  if (cmsType === 'file' && urlLooksLikePdf(row.url)) {
    cmsType = 'pdf';
  }
  return {
    label: row.title || row.label || 'Open file',
    url: row.url,
    cmsType,
    mimeType,
    openLabel: row.openLabel,
    icon: row.icon,
    sub: row.sub,
    pages: row.pages,
    allowDownload: row.allowDownload,
  };
}

export function materialTitleKey(label) {
  return String(label || '')
    .toLowerCase()
    .replace(/→/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function dropDuplicateMaterialLinks(links, existingUrls = []) {
  const seenPaths = new Set();
  const seenPdfNames = new Set();
  const seenTitles = new Set();
  const out = [];

  for (const link of links) {
    if (!link?.url) continue;
    if (existingUrls.some((u) => isSameDocumentAsset(u, link.url))) continue;

    const pathKey = documentPathKey(link.url);
    const pdfKey = pdfBasenameDedupeKey(link.url);
    const tKey = materialTitleKey(link.label);

    if (seenPaths.has(pathKey)) continue;
    if (pdfKey && seenPdfNames.has(pdfKey)) continue;
    if (tKey && seenTitles.has(tKey)) continue;

    seenPaths.add(pathKey);
    if (pdfKey) seenPdfNames.add(pdfKey);
    if (tKey) seenTitles.add(tKey);
    out.push(link);
  }
  return out;
}

/**
 * Attach published CMS rows to a task without duplicate Batch material rows.
 */
export function mergeCmsIntoTask(task, rawCmsLinks, taskId) {
  if (!task) return task;

  let cmsLinks = (rawCmsLinks || [])
    .map(normalizeCmsMaterialLink)
    .filter(Boolean)
    .filter((link) => !shouldDropCmsMaterialLink(link, taskId));

  if (taskId === 'lep-day2-assignment') {
    cmsLinks = cmsLinks.filter((link) => {
      const hay = `${link.label || ''} ${link.url || ''}`.toLowerCase();
      return !hay.includes('day-2-assignment') && !hay.includes('assignments: day 2');
    });
  }

  if (taskId === 'lep-day1-assignment' || taskId === 'lep-day2-assignment') {
    const pdfs = cmsLinks.filter((link) =>
      isInAppDocument(link.url, { cmsType: link.cmsType, mimeType: link.mimeType })
    );
    let next = { ...task };
    if (taskId === 'lep-day2-assignment') {
      const { readingDocument: _drop, ...rest } = next;
      next = rest;
    }
    const primaryPdf = pdfs[0];
    if (primaryPdf) {
      next.readingDocument = {
        label:
          primaryPdf.label ||
          (taskId === 'lep-day1-assignment' ? 'Day 1 assignment' : 'Day 2 assignment'),
        url: primaryPdf.url,
        cmsType: primaryPdf.cmsType,
        mimeType: primaryPdf.mimeType,
      };
      cmsLinks = cmsLinks.filter((l) => !isSameDocumentAsset(l.url, primaryPdf.url));
    }
    const existingUrls = [
      next.readingDocument?.url,
      ...(next.resourceLinks || []).map((l) => l?.url),
    ].filter(Boolean);
    const cms = dropDuplicateMaterialLinks(cmsLinks, existingUrls);
    if (!cms.length) return next;
    return { ...next, resourceLinks: [...(next.resourceLinks || []), ...cms] };
  }

  if (taskId === 'lep-orientation-schedule') {
    cmsLinks = cmsLinks.filter((link) => !isBatchCalendarMaterial(link));
    const pdfs = cmsLinks.filter((link) =>
      isInAppDocument(link.url, { cmsType: link.cmsType, mimeType: link.mimeType })
    );

    const next = { ...task };

    const primaryPdf = pdfs[0];
    if (primaryPdf) {
      const current = next.readingDocument?.url;
      if (!current || !isInAppDocument(current)) {
        next.readingDocument = {
          label: 'Program Schedule',
          url: primaryPdf.url,
          cmsType: primaryPdf.cmsType,
          mimeType: primaryPdf.mimeType,
        };
      } else if (isSameDocumentAsset(current, primaryPdf.url)) {
        next.readingDocument = {
          ...next.readingDocument,
          cmsType: next.readingDocument.cmsType || primaryPdf.cmsType,
          mimeType: next.readingDocument.mimeType || primaryPdf.mimeType,
        };
      }
      cmsLinks = pdfs.slice(1).filter((p) => !isSameDocumentAsset(p.url, next.readingDocument?.url));
    }
    const existingUrls = [
      next.readingDocument?.url,
      ...(next.resourceLinks || []).map((l) => l?.url),
    ].filter(Boolean);
    const cms = dropDuplicateMaterialLinks(cmsLinks, existingUrls);
    if (!cms.length) return next;
    return { ...next, resourceLinks: [...(next.resourceLinks || []), ...cms] };
  }

  const merged = task;

  const existingUrls = [
    merged.readingDocument?.url,
    ...(merged.resourceLinks || []).map((l) => l?.url),
  ].filter(Boolean);
  const cms = dropDuplicateMaterialLinks(cmsLinks, existingUrls).filter((l) => !isRetiredDocLink(l));
  if (!cms.length) return merged;
  return { ...merged, resourceLinks: [...(merged.resourceLinks || []), ...cms] };
}