import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Linking, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { WebView } from 'react-native-webview';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ILText from '../../components/il/ILText';
import { G } from '../../constants/guestTheme';
import { GuestBackBar } from '../guest/GuestBits';
import { Page, RedCta } from '../lep/LepBits';
import { ensureTaskPdfCached, readPdfChunkBase64 } from '../../utils/fetchTaskPdfBase64';
import { buildPdfViewerHtmlFromUrl, buildPdfViewerHtmlShell } from '../../utils/buildPdfViewerHtml';
import { getPdfJsAssetUris } from '../../utils/pdfJsAssets';
import { isInAppDocument, isPdfDocument, isWordDocx } from '../../utils/taskDocumentUri';
import { buildWordViewerHtml } from '../../utils/buildWordViewerHtml';
import { lmsUrl } from '../../constants/lmsHost';
import { useAuth } from '../../context/AuthContext';
import { setTaskReadingAck } from '../../utils/taskReadingAck';
import DocumentLoader from '../../components/program/DocumentLoader';

export default function TaskDocumentScreen({ route, navigation }) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { url, label, pages, ackProgramId, ackTaskId, allowDownload, cmsType, mimeType } =
    route.params || {};
  const readerOpts = { cmsType, mimeType };
  const rawUrl = String(url || '');
  const httpUrl = (rawUrl.match(/https?:\/\/\S+/i) || [''])[0] || lmsUrl(rawUrl.trim());
  const treatAsPdf =
    url &&
    (isPdfDocument(url) || isInAppDocument(url, readerOpts) || String(url).startsWith('file://'));
  // .docx: read in the app (converted on the phone); old .doc still goes to the phone's app.
  const isDocx = !treatAsPdf && !!url && isWordDocx(url, readerOpts);
  const contentReadyRef = useRef(false);
  const webRef = useRef(null);
  const pumpRef = useRef(null);
  const [html, setHtml] = useState(null);
  const [webBaseUrl, setWebBaseUrl] = useState('https://lmsironlady.web.app/');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [shown, setShown] = useState(false);
  const [openedOut, setOpenedOut] = useState(false);

  useEffect(() => {
    if (!html) return undefined;
    const t = setTimeout(() => setShown(true), 15000);
    return () => clearTimeout(t);
  }, [html]);

  const markRead = useCallback(() => {
    if (ackProgramId && ackTaskId && user?.uid) {
      setTaskReadingAck(user.uid, ackProgramId, ackTaskId).catch(() => {});
    }
  }, [ackProgramId, ackTaskId, user?.uid]);

  const failLoad = useCallback((e) => {
    pumpRef.current = null;
    setHtml(null);
    setError(
      e?.message === 'not_pdf'
        ? 'This PDF is not on the server yet. The full text is shown on the task screen instead.'
        : `Could not load this document. ${String(e?.message || 'unknown').slice(0, 120)}`
    );
    setLoading(false);
  }, []);

  const sendNextChunk = useCallback(async () => {
    const job = pumpRef.current;
    const webView = webRef.current;
    if (!job || !webView || job.awaitingAck) return;
    if (job.position >= job.size) {
      console.log(`[pdf] stream complete bytes=${job.size}`);
      pumpRef.current = null;
      webView.injectJavaScript('window.__pdfRender&&window.__pdfRender();true;');
      return;
    }
    const length = Math.min(49152, job.size - job.position);
    const index = job.sent;
    try {
      const b64 = await readPdfChunkBase64(job.path, job.position, length);
      if (pumpRef.current !== job || job.sent !== index) return;
      job.awaitingAck = true;
      job.pendingLength = length;
      job.pendingIndex = index;
      job.pendingB64 = b64;
      clearTimeout(job.timer);
      job.timer = setTimeout(() => {
        const current = pumpRef.current;
        const view = webRef.current;
        if (!current || current !== job || !current.awaitingAck || !view) return;
        console.log(`[pdf] chunk retry ${index + 1}`);
        view.injectJavaScript(
          `window.__pdfAppend&&window.__pdfAppend(${index},${JSON.stringify(b64)});true;`
        );
      }, 800);
      console.log(`[pdf] chunk ${index + 1} bytes=${length} at=${job.position}/${job.size}`);
      webView.injectJavaScript(
        `window.__pdfAppend&&window.__pdfAppend(${index},${JSON.stringify(b64)});true;`
      );
    } catch (e) {
      if (pumpRef.current === job) failLoad(e);
    }
  }, [failLoad]);

  const startStream = useCallback(() => {
    const job = pumpRef.current;
    if (!job || job.started) return;
    job.started = true;
    console.log('[pdf] pdfjs init');
    void sendNextChunk();
  }, [sendNextChunk]);

  const openPdfFromCache = useCallback(
    async (isCancelled, pdfAssets, sourceUrl) => {
      try {
        console.log(`[pdf] url received ${sourceUrl}`);
        const file = await ensureTaskPdfCached(sourceUrl);
        if (isCancelled()) return;
        console.log(`[pdf] cached bytes=${file.size}`);
        pumpRef.current = {
          path: file.path,
          size: file.size,
          position: 0,
          sent: 0,
          pendingLength: 0,
          awaitingAck: false,
          started: false,
          timer: null,
        };
        if (pdfAssets?.baseUrl) setWebBaseUrl(pdfAssets.baseUrl);
        setHtml(buildPdfViewerHtmlShell(pages, label || 'Document', pdfAssets));
        setError(null);
        setLoading(false);
      } catch (e) {
        if (!isCancelled()) failLoad(e);
      }
    },
    [label, pages, failLoad]
  );

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      setHtml(null);
      setShown(false);
      setOpenedOut(false);
      contentReadyRef.current = false;
      clearTimeout(pumpRef.current?.timer);
      pumpRef.current = null;

      if (!url) {
        setError('No document URL.');
        setLoading(false);
        return;
      }

      if (!/^https?:\/\//i.test(httpUrl)) {
        if (!cancelled) failLoad(new Error('no-link'));
        return;
      }
      if (!treatAsPdf && isDocx) {
        let origin = 'https://lmsironlady.web.app/';
        try {
          origin = `${new URL(httpUrl).origin}/`;
        } catch {
          /* keep the LMS origin */
        }
        if (!cancelled) {
          setWebBaseUrl(origin);
          setHtml(buildWordViewerHtml(httpUrl));
          setLoading(false);
        }
        return;
      }
      if (!treatAsPdf) {
        if (!cancelled) {
          setError('word');
          setLoading(false);
        }
        return;
      }
      // The app's own download fails on this phone. The WebView fetches the same https
      // file Chrome already opened, from the file's own site so the read is same-origin.
      try {
        const pdfAssets = await getPdfJsAssetUris();
        if (cancelled) return;
        let origin = 'https://lmsironlady.web.app/';
        try {
          origin = `${new URL(httpUrl).origin}/`;
        } catch {
          /* keep the LMS origin */
        }
        setWebBaseUrl(origin);
        setHtml(buildPdfViewerHtmlFromUrl(httpUrl, pages, label || 'Document', pdfAssets));
        setLoading(false);
      } catch (e) {
        if (!cancelled) failLoad(e);
      }
    }

    load();
    return () => {
      cancelled = true;
      clearTimeout(pumpRef.current?.timer);
    };
  }, [url, httpUrl, label, pages, treatAsPdf, isDocx, failLoad]);

  const onWebMessage = useCallback(
    (event) => {
      let data;
      try {
        data = JSON.parse(event.nativeEvent.data);
      } catch {
        return;
      }
      if (data?.type === 'pdf-chunk-ack') {
        const job = pumpRef.current;
        if (!job || data.n !== job.sent + 1) return;
        clearTimeout(job.timer);
        job.position += job.pendingLength;
        job.sent += 1;
        job.awaitingAck = false;
        void sendNextChunk();
        return;
      }
      if (data?.type === 'pdf-log') {
        console.log(`[pdf] ${data.stage || 'viewer'}`);
        return;
      }
      if (data?.type === 'pdf-ready') {
        contentReadyRef.current = true;
        setError(null);
        setShown(true);
        markRead();
      }
      if (data?.type === 'pdf-error') {
        if (contentReadyRef.current) return;
        clearTimeout(pumpRef.current?.timer);
        pumpRef.current = null;
        setHtml(null);
        setError(`Could not load this document. ${String(data.message || 'viewer').slice(0, 160)}`);
        setLoading(false);
      }
    },
    [markRead, sendNextChunk]
  );

  const pageHint =
    pages?.length === 1
      ? `Page ${pages[0]}`
      : pages?.length
        ? `Pages ${pages.join(', ')}`
        : 'Full document';

  return (
    <Page>
      <StatusBar style="dark" />
      <View style={{ paddingTop: Math.max(insets.top, 8) }}>
        <GuestBackBar
          title={label || 'Document'}
          sub={`Read in app · ${pageHint}`}
          onBack={() => navigation.goBack()}
        />
      </View>

      {loading && !html && !error && !openedOut ? <DocumentLoader label={label} /> : null}

      {openedOut && !error ? (
        <View style={{ flex: 1, paddingHorizontal: 24, justifyContent: 'center' }}>
          <ILText role="body" color={G.body} style={{ fontSize: 15, lineHeight: 22, textAlign: 'center' }}>
            The document opens in the viewer. If it is not in front, tap below.
          </ILText>
          <View style={{ marginTop: 20 }}>
            <RedCta label="Open PDF" onPress={() => Linking.openURL(httpUrl || url).catch((e) => failLoad(e))} />
          </View>
        </View>
      ) : null}

      {error === 'word' ? (
        <View style={{ flex: 1, paddingHorizontal: 24, justifyContent: 'center' }}>
          <ILText role="body" color={G.body} style={{ fontSize: 15, lineHeight: 22 }}>
            Word templates open in your phone’s document app. Tap below to download the template,
            then return here to finish the task.
          </ILText>
          <View style={{ marginTop: 20 }}>
            <RedCta label="Open template" onPress={() => Linking.openURL(url).catch(() => {})} />
          </View>
        </View>
      ) : null}

      {error && error !== 'word' ? (
        <View style={{ flex: 1, paddingHorizontal: 24, justifyContent: 'center' }}>
          <ILText role="body" color={G.body} style={{ fontSize: 15, lineHeight: 22, textAlign: 'center' }}>
            {error}
          </ILText>
          {url ? (
            <View style={{ marginTop: 20 }}>
              <RedCta label="Open PDF in browser" onPress={() => Linking.openURL(httpUrl || url).catch((e) => failLoad(e))} />
            </View>
          ) : null}
        </View>
      ) : null}

      {!error && html ? (
        <View style={{ flex: 1 }}>
          <WebView
            ref={webRef}
            source={{ html, baseUrl: webBaseUrl }}
            style={{ flex: 1, backgroundColor: '#F7F6E4' }}
            originWhitelist={['*']}
            javaScriptEnabled
            domStorageEnabled
            allowsInlineMediaPlayback
            allowFileAccess
            allowUniversalAccessFromFileURLs
            mixedContentMode="always"
            setSupportMultipleWindows={false}
            onMessage={onWebMessage}
            onLoadEnd={startStream}
          />
          {!shown ? (
            <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#F7F6E4' }}>
              <DocumentLoader label={label} />
            </View>
          ) : null}
        </View>
      ) : null}

      {isDocx && html ? (
        <View style={{ paddingHorizontal: 20, paddingBottom: Math.max(insets.bottom, 12) + 8 }}>
          <RedCta
            label="Open in Word app"
            icon="download"
            onPress={() => Linking.openURL(httpUrl || url).catch(() => {})}
          />
        </View>
      ) : null}

      {allowDownload && url && treatAsPdf ? (
        <View style={{ paddingHorizontal: 20, paddingBottom: Math.max(insets.bottom, 12) + 8 }}>
          <RedCta
            label="Download PDF"
            icon="download"
            onPress={() => Linking.openURL(url).catch(() => {})}
          />
        </View>
      ) : null}
    </Page>
  );
}