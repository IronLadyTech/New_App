import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Image, Modal, Platform, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { VideoView, useVideoPlayer } from 'expo-video';
import { useEventListener } from 'expo';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Pressable from '../il/Press';
import { useVideoLandscape } from '../../hooks/useVideoOrientation';
import { useVideoProgressTracking } from '../../hooks/useVideoProgressTracking';
import {
  allowYoutubeEmbedRequest,
  recordingOpensOutside,
  toPlayerSource,
  youtubeEmbedHtml,
  youtubeIdFromUri,
  YOUTUBE_EMBED_ORIGIN,
} from '../../utils/videoSource';
import { openLink } from '../../utils/openLink';

/** Largest 16:9 rectangle that fits the available stage. */
function fit16x9(maxW, maxH) {
  if (!maxW || !maxH) return { width: 0, height: 0 };
  const widthFromHeight = maxH * (16 / 9);
  if (widthFromHeight <= maxW) {
    return { width: widthFromHeight, height: maxH };
  }
  return { width: maxW, height: maxW * (9 / 16) };
}

function NativeVideo({ source, width, height, trackKey, onStart, onProgress, allowsFullscreen = false, autoPlay = false }) {
  const player = useVideoPlayer(source, (p) => {
    p.loop = false;
    // Picked from "Up next": it starts by itself.
    if (autoPlay) p.play();
  });
  useVideoProgressTracking(player, trackKey);
  // Furthest point reached, for "watch before you mark it" (timeUpdate interval set by the hook).
  useEventListener(player, 'playingChange', ({ isPlaying }) => {
    if (isPlaying) onStart?.();
  });
  useEventListener(player, 'timeUpdate', ({ currentTime }) => {
    const duration = player?.duration;
    if (duration && duration >= 1) onProgress?.(Math.min(1, currentTime / duration));
  });
  useEventListener(player, 'playToEnd', () => onProgress?.(1));

  return (
    <VideoView
      style={{ width, height, backgroundColor: '#000' }}
      player={player}
      allowsFullscreen={allowsFullscreen}
      contentFit="contain"
      nativeControls
    />
  );
}

/** The WebView package has no web build: in a browser the same video plays in an iframe. */
function WebYoutube({ id, width, height, onProgress }) {
  const frame = useRef(null);
  const report = useRef(onProgress);
  report.current = onProgress;
  useEffect(() => {
    let duration = 0;
    const hear = (e) => {
      if (e.source !== frame.current?.contentWindow) return;
      let info;
      try {
        info = JSON.parse(e.data)?.info;
      } catch {
        return;
      }
      if (info?.duration) duration = info.duration;
      if (info?.currentTime > 0 && duration) report.current?.(Math.min(1, info.currentTime / duration));
    };
    window.addEventListener('message', hear);
    // The player only reports its time to a page that says it is listening.
    const ask = setInterval(() => frame.current?.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 1 }), '*'), 600);
    return () => {
      window.removeEventListener('message', hear);
      clearInterval(ask);
    };
  }, []);
  return React.createElement('iframe', {
    ref: frame,
    src: `https://www.youtube.com/embed/${id}?autoplay=1&rel=0&playsinline=1&enablejsapi=1&origin=${encodeURIComponent(window.location.origin)}`,
    title: 'Video',
    allow: 'autoplay; encrypted-media; fullscreen; picture-in-picture',
    referrerPolicy: 'strict-origin-when-cross-origin',
    allowFullScreen: true,
    // Her cover shows until the player has loaded.
    style: { width, height, border: 0, background: `#000 url(https://i.ytimg.com/vi/${id}/hqdefault.jpg) center / cover` },
  });
}

function YoutubeEmbed({ uri, width, height, onProgress, allowsFullscreenVideo = false }) {
  const id = youtubeIdFromUri(uri);
  // The page fills the WebView (100%), so it depends on the video only: a size change (rotate,
  // layout settling) no longer reloads the player from the start.
  const html = useMemo(() => (id ? youtubeEmbedHtml(id) : null), [id]);
  if (!html || !(width > 0 && height > 0)) return null;

  if (Platform.OS === 'web') return <WebYoutube id={id} width={width} height={height} onProgress={onProgress} />;

  return (
    <WebView
      source={{ html, baseUrl: YOUTUBE_EMBED_ORIGIN }}
      startInLoadingState
      renderLoading={() => (
        <View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: '#000' }}>
          <ActivityIndicator color="#FFFFFF" />
        </View>
      )}
      style={{ width, height, backgroundColor: '#000' }}
      allowsFullscreenVideo={allowsFullscreenVideo}
      allowsInlineMediaPlayback
      mediaPlaybackRequiresUserAction={false}
      javaScriptEnabled
      domStorageEnabled
      originWhitelist={['*']}
      scalesPageToFit={false}
      setBuiltInZoomControls={false}
      automaticallyAdjustContentInsets={false}
      contentInsetAdjustmentBehavior="never"
      scrollEnabled={false}
      // Learners never leave for YouTube: logo, title and suggestion taps are dropped.
      setSupportMultipleWindows={false}
      onShouldStartLoadWithRequest={allowYoutubeEmbedRequest}
      onOpenWindow={() => {}}
      // youtubeEmbedHtml posts { yt: 'progress', t, d } as the player plays.
      onMessage={(e) => {
        try {
          const m = JSON.parse(e.nativeEvent.data);
          if (m?.yt === 'progress' && m.d > 0) onProgress?.(Math.min(1, m.t / m.d));
          if (m?.yt === 'ended') onProgress?.(1);
        } catch {
          /* not ours */
        }
      }}
    />
  );
}

function PlayOverlay({ onPress }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Play video"
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        right: 0,
        bottom: 0,
        zIndex: 3,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <View
        style={{
          width: 56,
          height: 56,
          borderRadius: 28,
          backgroundColor: '#E52A2A',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <MaterialIcons name="play-arrow" size={32} color="#FFFFFF" />
      </View>
    </Pressable>
  );
}

function VideoFrame({
  uri,
  fill,
  poster,
  started,
  onStart,
  trackKey,
  onPlaybackStart,
  onProgress,
  allowsNativeFullscreen = false,
  allowsYoutubeFullscreen = false,
  autoPlay = false,
}) {
  const youtubeId = youtubeIdFromUri(uri);
  // Every video gets a cover: its own picture, else YouTube's thumbnail, else an Iron Lady card.
  const cover = poster || (youtubeId ? { uri: `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg` } : null);
  const showPoster = !!cover;
  // Until she taps, only the cover shows (no player loaded); one tap starts the video.
  const showGate = !started;
  const [box, setBox] = useState({ width: 0, height: 0 });

  return (
    <View
      onLayout={(e) => {
        const { width, height: measured } = e.nativeEvent.layout;
        const nextW = Math.round(width);
        const nextH = Math.round(measured);
        setBox((prev) => (
          Math.abs(prev.width - nextW) < 2 && Math.abs(prev.height - nextH) < 2
            ? prev
            : { width: nextW, height: nextH }
        ));
      }}
      style={
        fill
          ? { flex: 1, width: '100%', backgroundColor: '#000', overflow: 'hidden' }
          : { width: '100%', aspectRatio: 16 / 9, backgroundColor: '#000', overflow: 'hidden' }
      }
    >
      {showGate && showPoster ? (
        <Image
          source={cover}
          style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, width: '100%', height: '100%' }}
          resizeMode="cover"
        />
      ) : null}
      {showGate && !showPoster ? (
        <View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, backgroundColor: '#0E3A44', alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 14 }}>
          <Text style={{ color: 'rgba(255,255,255,0.55)', fontSize: 11, fontWeight: '700', letterSpacing: 3 }}>IRON LADY</Text>
        </View>
      ) : null}
      {showGate ? <PlayOverlay onPress={onStart} /> : null}
      {!showGate && box.width > 0 && box.height > 0 ? (
        youtubeId ? (
          <YoutubeEmbed
            uri={uri}
            width={box.width}
            height={box.height}
            onProgress={onProgress}
            allowsFullscreenVideo={allowsYoutubeFullscreen}
          />
        ) : (
          <NativeVideo
            source={toPlayerSource(uri)}
            width={box.width}
            height={box.height}
            trackKey={trackKey}
            onStart={onPlaybackStart}
            onProgress={onProgress}
            allowsFullscreen={allowsNativeFullscreen}
            // The player only appears after her tap (or an Up next pick), so it starts at once.
            autoPlay
          />
        )
      ) : null}
    </View>
  );
}

/** Our own row under a YouTube video. */
export const YOUTUBE_BAR_H = 44;

function FullscreenButton({ onPress, style }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Full screen video"
      hitSlop={10}
      style={[
        {
          width: 36,
          height: 36,
          borderRadius: 18,
          backgroundColor: 'rgba(0,0,0,0.55)',
          alignItems: 'center',
          justifyContent: 'center',
        },
        style,
      ]}
    >
      <MaterialIcons name="fullscreen" size={20} color="#FFFFFF" />
    </Pressable>
  );
}

/**
 * trackKey names the video on the CX dashboard (task / practice / asset id); falls back to the uri.
 * onStart() when playback begins; onProgress(0–1) as it plays — both optional.
 */
export default function PracticeVideo({ uri, poster, trackKey = uri, onStart, onProgress, autoPlay = false }) {
  const [landscape, setLandscape] = useState(false);
  // autoPlay: no tap on the poster needed (a video picked from "Up next").
  const [started, setStarted] = useState(Boolean(autoPlay));
  const [stage, setStage] = useState({ width: 0, height: 0 });
  const insets = useSafeAreaInsets();
  useVideoLandscape(landscape);
  const frame = fit16x9(stage.width, stage.height);
  // Sideways, the notch is on one side: keep that much clear on both, so the video stays centred.
  const side = Math.max(insets.left, insets.right);

  if (!uri) return null;

  const closeLandscape = () => setLandscape(false);
  const outside = recordingOpensOutside(uri);
  const beginPlayback = () => {
    // A Zoom or Drive recording: our player cannot show it, so it opens there.
    if (outside) {
      onStart?.();
      openLink(uri);
      return;
    }
    setStarted(true);
    onStart?.();
  };

  return (
    <>
      {!landscape ? (
        <View
          style={{
            marginTop: 12,
            borderRadius: 16,
            overflow: 'hidden',
            backgroundColor: '#000',
          }}
        >
          <VideoFrame
            uri={uri}
            poster={poster}
            started={started}
            onStart={beginPlayback}
            trackKey={trackKey}
            onPlaybackStart={onStart}
            onProgress={onProgress}
            autoPlay={autoPlay}
          />
          {started && youtubeIdFromUri(uri) ? (
            // YouTube keeps its own buttons in the corners; ours sat on top of its settings wheel.
            <Pressable
              onPress={() => setLandscape(true)}
              accessibilityRole="button"
              accessibilityLabel="Full screen video"
              style={{ height: YOUTUBE_BAR_H, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}
            >
              <MaterialIcons name="fullscreen" size={22} color="#FFFFFF" />
              <Text style={{ marginLeft: 6, color: '#FFFFFF', fontSize: 14, fontWeight: '600' }}>Full screen</Text>
            </Pressable>
          ) : (
            <FullscreenButton
              onPress={() => {
                beginPlayback();
                if (!outside) setLandscape(true);
              }}
              style={{ position: 'absolute', top: 10, right: 10, zIndex: 4 }}
            />
          )}
        </View>
      ) : null}

      <Modal
        visible={landscape}
        animationType="fade"
        // Draw under the system bars, so the inset padding below is the only gap. Without these,
        // Android already shrinks the modal for the bars and the padding took them off twice.
        statusBarTranslucent
        navigationBarTranslucent
        supportedOrientations={['landscape', 'landscape-left', 'landscape-right']}
        onRequestClose={closeLandscape}
      >
        <View style={{ flex: 1, backgroundColor: '#000' }}>
          {/* The video uses the full height. Only the sides keep clear of the notch. The insets
              here can still be the upright ones (notch on top, home bar below) when the modal
              turns, and taking those off top and bottom made the full-screen video small. */}
          <View
            style={{
              flex: 1,
              alignItems: 'center',
              justifyContent: 'center',
              paddingLeft: side,
              paddingRight: side,
            }}
            onLayout={(e) => {
              const { width, height: measured } = e.nativeEvent.layout;
              const nextW = Math.max(0, Math.round(width - 2 * side));
              const nextH = Math.max(0, Math.round(measured));
              setStage((prev) => (prev.width === nextW && prev.height === nextH ? prev : { width: nextW, height: nextH }));
            }}
          >
            {frame.width > 0 && frame.height > 0 ? (
              <View style={{ width: frame.width, height: frame.height }}>
                <VideoFrame
                  uri={uri}
                  fill
                  poster={poster}
                  started={started}
                  onStart={beginPlayback}
                  trackKey={trackKey}
                  onPlaybackStart={onStart}
                  onProgress={onProgress}
                  allowsNativeFullscreen
                  allowsYoutubeFullscreen
                />
              </View>
            ) : null}
          </View>
          <Pressable
            onPress={closeLandscape}
            accessibilityRole="button"
            accessibilityLabel="Exit full screen"
            hitSlop={10}
            style={{
              position: 'absolute',
              top: 12,
              right: side + 8,
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: 'rgba(255,255,255,0.14)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <MaterialIcons name="close" size={22} color="#FFFFFF" />
          </Pressable>
        </View>
      </Modal>
    </>
  );
}
