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
  const [html, setHtml] = useState(null);
  const [fileUri, setFileUri] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [shown, setShown] = useState(false);
  const [loadStage, setLoadStage] = useState('url'); // url | file | embed

  useEffect(() => {
    if (!html && !fileUri) return undefined;
    const t = setTimeout(() => setShown(true), 12000);
    return () => clearTimeout(t);
  }, [html, fileUri]);

  const markRead = useCallback(() => {
    if (ackProgramId && ackTaskId && user?.uid) {
      setTaskReadingAck(user.uid, ackProgramId, ackTaskId).catch(() => {});
    }
  }, [ackProgramId, ackTaskId, user?.uid]);

  const failLoad = useCallback((e) => {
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
      setError('Could not load this document. Check your connection and try again.');
      setLoading(false);
    }
  }, []);

  const loadWithPdfJs = useCallback(
    async (isCancelled) => {
      try {
        const base64 =
          Platform.OS === 'web' ? await fetchTaskPdfBase64ViaFetch(url) : await fetchTaskPdfBase64(url);
        if (isCancelled()) return;
        const docLabel = label || 'Document';
        pdfShellReadyRef.current = false;
        pendingBase64Ref.current = pdfNeedsChunkedInject(base64) ? base64 : null;
        setLoadStage('embed');
        setHtml(
          pendingBase64Ref.current
            ? buildPdfViewerHtmlShell(pages, docLabel)
            : buildPdfViewerHtml(base64, pages, docLabel)
        );
        setFileUri(null);
        setLoading(false);
        if (!pendingBase64Ref.current) markRead();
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
      setFileUri(null);
      setShown(false);
      pendingBase64Ref.current = null;
      pdfShellReadyRef.current = false;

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

      const remote = /^https?:\/\//i.test(String(url));

      if (remote && Platform.OS !== 'web') {
        if (!cancelled) {
          setLoadStage('url');
          setHtml(buildPdfViewerHtmlFromUrl(url, pages, label || 'Document'));
          setLoading(false);
        }
        return;
      }

      if (Platform.OS === 'web' && remote) {
        if (!cancelled) {
          setLoadStage('url');
          setHtml(buildPdfViewerHtmlFromUrl(url, pages, label || 'Document'));
          setLoading(false);
        }
        return;
      }

      if (remote) {
        try {
          const uri = await fetchTaskPdfFileUri(url);
          if (!cancelled && uri) {
            setLoadStage('file');
            setFileUri(uri);
            setLoading(false);
            markRead();
            return;
          }
        } catch {
          // fall through to pdf.js embed
        }
      }

      await loadWithPdfJs(() => cancelled);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [url, label, pages, markRead, loadWithPdfJs]);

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
        setShown(true);
        markRead();
      }
      if (data?.type === 'pdf-error') {
        if (loadStage === 'url') {
          setHtml(null);
          setLoading(true);
          setLoadStage('file');
          fetchTaskPdfFileUri(url)
            .then((uri) => {
              if (uri) {
                setFileUri(uri);
                setLoading(false);
                markRead();
                return;
              }
              setFileUri(null);
              return loadWithPdfJs(() => false);
            })
            .catch(() => loadWithPdfJs(() => false));
          return;
        }
        setError('Could not load this document. Check your connection and try again.');
        setLoading(false);
      }
    },
    [markRead, loadStage, url, loadWithPdfJs, tryInjectPendingPdf]
  );

  const onPdfJsLoadEnd = useCallback(() => {
    tryInjectPendingPdf();
  }, [tryInjectPendingPdf]);

  const onFileViewerError = useCallback(() => {
    setFileUri(null);
    setLoading(true);
    loadWithPdfJs(() => false);
  }, [loadWithPdfJs]);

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

      {loading && !html && !fileUri ? <DocumentLoader label={label} /> : null}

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

      {fileUri ? (
        <View style={{ flex: 1 }}>
          <WebView
            ref={webRef}
            source={{ uri: fileUri }}
            style={{ flex: 1, backgroundColor: '#F7F6E4' }}
            originWhitelist={['*']}
            allowFileAccess
            allowUniversalAccessFromFileURLs
            {...(Platform.OS === 'ios' && fileUri.includes('/')
              ? { allowingReadAccessToURL: fileUri.slice(0, fileUri.lastIndexOf('/') + 1) }
              : {})}
            onLoadEnd={() => {
              setShown(true);
              markRead();
            }}
            onError={onFileViewerError}
            onHttpError={onFileViewerError}
          />
        </View>
      ) : null}

      {html ? (
        <View style={{ flex: 1 }}>
          <WebView
            ref={webRef}
            source={{ html, baseUrl: 'https://lmsironlady.web.app/' }}
            style={{ flex: 1, backgroundColor: '#F7F6E4' }}
            originWhitelist={['*']}
            javaScriptEnabled
            domStorageEnabled
            allowsInlineMediaPlayback
            allowFileAccess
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