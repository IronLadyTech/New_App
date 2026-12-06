import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import * as Linking from 'expo-linking';
import { StatusBar } from 'expo-status-bar';
import { WebView } from 'react-native-webview';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ILText from '../../components/il/ILText';
import { G } from '../../constants/guestTheme';
import { GuestBackBar } from '../guest/GuestBits';
import { Page, RedCta } from '../lep/LepBits';
import {
  fetchTaskPdfBase64,
  fetchTaskPdfBase64ViaFetch,
  fetchTaskPdfFileUri,
} from '../../utils/fetchTaskPdfBase64';
import {
  buildPdfViewerHtml,
  buildPdfViewerHtmlFromUrl,
  buildPdfViewerHtmlShell,
  pdfNeedsChunkedInject,
} from '../../utils/buildPdfViewerHtml';
import { injectPdfBase64IntoWebView } from '../../utils/injectPdfIntoWebView';
import { getPdfJsAssetUris } from '../../utils/pdfJsAssets';
import { isPdfDocument } from '../../utils/taskDocumentUri';
import { useAuth } from '../../context/AuthContext';
import { setTaskReadingAck } from '../../utils/taskReadingAck';
import DocumentLoader from '../../components/program/DocumentLoader';

export default function TaskDocumentScreen({ route, navigation }) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { url, label, pages, ackProgramId, ackTaskId, allowDownload } = route.params || {};
  const webRef = useRef(null);
  const pendingBase64Ref = useRef(null);
  const pdfShellReadyRef = useRef(false);
  const pdfAssetsRef = useRef(null);
  const loadStageRef = useRef('embed');
  const contentReadyRef = useRef(false);
  const embedFallbackTriedRef = useRef(false);
  const [html, setHtml] = useState(null);
  const [webBaseUrl, setWebBaseUrl] = useState('https://lmsironlady.web.app/');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [shown, setShown] = useState(false);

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
    setHtml(null);
    setError(
      e?.message === 'not_pdf'
        ? 'This PDF is not on the server yet. The full text is shown on the task screen instead.'
        : 'Could not load this document. Check your connection and try again.'
    );
    setLoading(false);
  }, []);

  const tryInjectPendingPdf = useCallback(async () => {
    const pending = pendingBase64Ref.current;
    if (!pending || !pdfShellReadyRef.current || !webRef.current) return;
    try {
      await injectPdfBase64IntoWebView(webRef.current, pending);
      pendingBase64Ref.current = null;
    } catch {
      if (!contentReadyRef.current) {
        setHtml(null);
        setError('Could not load this document. Check your connection and try again.');
        setLoading(false);
      }
    }
  }, []);

  const openPdfWithEmbed = useCallback(
    async (isCancelled, pdfAssets, sourceUrl) => {
      try {
        const fetchUrl = sourceUrl || url;
        const base64 =
          Platform.OS === 'web'
            ? await fetchTaskPdfBase64ViaFetch(fetchUrl)
            : await fetchTaskPdfBase64(fetchUrl);
        if (isCancelled()) return;
        const docLabel = label || 'Document';
        pdfShellReadyRef.current = false;
        loadStageRef.current = 'embed';
        // Large PDFs: render from RN download bytes (same path that worked before 82342a1).
        if (pdfNeedsChunkedInject(base64)) {
          pendingBase64Ref.current = base64;
          setHtml(buildPdfViewerHtmlShell(pages, docLabel, pdfAssets));
        } else {
          pendingBase64Ref.current = null;
          setHtml(buildPdfViewerHtml(base64, pages, docLabel, pdfAssets));
          markRead();
        }
        setError(null);
        setLoading(false);
        if (pendingBase64Ref.current) tryInjectPendingPdf();
      } catch (e) {
        if (!isCancelled()) failLoad(e);
      }
    },
    [url, label, pages, markRead, failLoad, tryInjectPendingPdf]
  );

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      setHtml(null);
      setShown(false);
      pendingBase64Ref.current = null;
      pdfShellReadyRef.current = false;
      contentReadyRef.current = false;
      embedFallbackTriedRef.current = false;
      loadStageRef.current = 'embed';

      if (!url) {
        setError('No document URL.');
        setLoading(false);
        return;
      }

      if (!isPdfDocument(url)) {
        setError('word');
        setLoading(false);
        return;
      }

      let pdfAssets;
      try {
        pdfAssets = await getPdfJsAssetUris();
        pdfAssetsRef.current = pdfAssets;
        if (!cancelled) setWebBaseUrl(pdfAssets.baseUrl || 'https://lmsironlady.web.app/');
      } catch {
        if (!cancelled) failLoad(new Error('pdf_assets'));
        return;
      }

      const remote = /^https?:\/\//i.test(String(url));

      if (remote && Platform.OS === 'web') {
        if (!cancelled) {
          loadStageRef.current = 'url';
          setHtml(buildPdfViewerHtmlFromUrl(url, pages, label || 'Document', pdfAssets));
          setLoading(false);
        }
        return;
      }

      if (remote && Platform.OS !== 'web') {
        try {
          await fetchTaskPdfFileUri(url);
        } catch (e) {
          if (!cancelled) failLoad(e);
          return;
        }
      }

      await openPdfWithEmbed(() => cancelled, pdfAssets, url);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [url, label, pages, failLoad, openPdfWithEmbed]);

  const onWebMessage = useCallback(
    (event) => {
      let data;
      try {
        data = JSON.parse(event.nativeEvent.data);
      } catch {
        return;
      }
      if (data?.type === 'pdf-shell-ready') {
        pdfShellReadyRef.current = true;
        tryInjectPendingPdf();
      }
      if (data?.type === 'pdf-ready') {
        contentReadyRef.current = true;
        setError(null);
        setShown(true);
        markRead();
      }
      if (data?.type === 'pdf-error') {
        if (contentReadyRef.current) return;
        const pdfAssets = pdfAssetsRef.current;
        if (loadStageRef.current === 'url' && pdfAssets && url && !embedFallbackTriedRef.current) {
          embedFallbackTriedRef.current = true;
          setHtml(null);
          setError(null);
          setLoading(true);
          openPdfWithEmbed(() => false, pdfAssets, url);
          return;
        }
        setHtml(null);
        setError('Could not load this document. Check your connection and try again.');
        setLoading(false);
      }
    },
    [markRead, url, openPdfWithEmbed, tryInjectPendingPdf]
  );

  const onPdfJsLoadEnd = useCallback(() => {
    tryInjectPendingPdf();
  }, [tryInjectPendingPdf]);

  const pageHint =
    pages?.length === 1
      ? `Page ${pages[0]}`
      : pages?.length
        ? `Pages ${pages.join(', ')}`
        : 'Full document';

  const webViewAllowsReadDir =
    Platform.OS === 'ios' && webBaseUrl.startsWith('file://') ? webBaseUrl : undefined;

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

      {loading && !html && !error ? <DocumentLoader label={label} /> : null}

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
              <RedCta label="Open PDF in browser" onPress={() => Linking.openURL(url).catch(() => {})} />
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
            {...(webViewAllowsReadDir ? { allowingReadAccessToURL: webViewAllowsReadDir } : {})}
            onMessage={onWebMessage}
            onLoadEnd={onPdfJsLoadEnd}
          />
          {!shown ? (
            <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#F7F6E4' }}>
              <DocumentLoader label={label} />
            </View>
          ) : null}
        </View>
      ) : null}

      {allowDownload && url && isPdfDocument(url) ? (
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