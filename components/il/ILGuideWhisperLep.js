import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import Pressable from './Press';
import ILText from './ILText';
import { G, af } from '../../constants/guestTheme';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { IL_GUIDE_SURFACES } from '../../constants/ilGuide';
import { useILGuideWhisper } from '../../hooks/useILGuideWhisper';
import { GuideFace, WhiteCard } from '../../screens/lep/LepBits';
import { useLepNav } from '../../screens/lep/useLepNav';
import { PROGRAMS } from '../../constants/programs';

/**
 * LEP-styled IL Guide card.
 * When `fallbackQuote` is set, the message shows immediately and stays put
 * (no fetch / no late swap that looks like typing).
 */
export default function ILGuideWhisperLep({
  surface = IL_GUIDE_SURFACES.LEARN,
  guideContext = null,
  fallbackQuote = '',
  subtitle = 'Executive Mentor',
  style,
  children,
  /** When true (default if fallbackQuote is set), never replace the quote with a late API whisper. */
  instant = undefined,
}) {
  const nav = useLepNav();
  const staticQuote = String(fallbackQuote || '').trim();
  // Local copy wins — no cloud fetch, no late swap that looks like re-typing.
  if (staticQuote) {
    return (
      <StaticWhisperCard
        message={staticQuote}
        subtitle={subtitle}
        style={style}
        guideContext={guideContext}
        nav={nav}
      >
        {children}
      </StaticWhisperCard>
    );
  }

  return (
    <DynamicWhisperCard
      surface={surface}
      guideContext={guideContext}
      subtitle={subtitle}
      style={style}
      nav={nav}
    >
      {children}
    </DynamicWhisperCard>
  );
}

function StaticWhisperCard({ message, subtitle, style, children, guideContext = null, nav = null }) {
  const [hidden, setHidden] = useState(false);
  const openTarget = resolveWhisperOpenTarget(guideContext, { message });
  if (hidden) return null;
  return (
    <WhisperShell
      message={message}
      subtitle={subtitle}
      style={style}
      onDismiss={() => setHidden(true)}
      onOpenNext={openTarget && nav ? () => openWhisperTarget(nav, openTarget) : undefined}
      openNextLabel={openTarget?.label}
    >
      {children}
    </WhisperShell>
  );
}

function normMatchText(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/[—–−]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Resolve the upcoming item the whisper is nudging — task, live session, or practice. */
function resolveWhisperOpenTarget(guideContext, { message = '', apiTaskId = null } = {}) {
  const dues = Array.isArray(guideContext?.lepDues) ? guideContext.lepDues : [];
  const openDues = dues.filter((d) => d && !d.done);
  const msg = normMatchText(message);

  // The button opens what the message talks about. It used to fall back to the first due item
  // (often a live session), so "today's next step: Feedback — Guiding Stars" showed
  // "Open schedule". Only an item named in the message is a match.
  const mentions = (title) => {
    const t = normMatchText(title);
    return Boolean(t) && msg.includes(t);
  };
  const matchedDue = openDues.find((d) => mentions(d.title)) || null;
  const namedPractice = guideContext?.openPractice && mentions(guideContext.openPractice.title) ? guideContext.openPractice : null;

  // Back after days away: the card plays the suggested podcast episode.
  if (guideContext?.welcomeBack?.watch && /welcome back/i.test(msg) && /podcast/i.test(msg)) {
    return { kind: 'watch', watch: guideContext.welcomeBack.watch, label: 'Play episode →' };
  }
  if (namedPractice && (namedPractice.taskId || namedPractice.practiceId) && !matchedDue) {
    return namedPractice.taskId
      ? { kind: 'task', id: namedPractice.taskId, label: 'Open this task →' }
      : { kind: 'practice', item: namedPractice, label: 'Start practice →' };
  }
  if (matchedDue?.taskId) {
    return { kind: 'task', id: matchedDue.taskId, label: 'Open next task →' };
  }
  // "pick up <her next journey task> next": open that task. Without this the button fell
  // through to the first open practice, so the card named one task and opened another.
  const nextTask = guideContext?.journeyNextTask;
  if (nextTask?.id && mentions(nextTask.title)) {
    return { kind: 'task', id: nextTask.id, label: 'Open this task →' };
  }
  if (matchedDue?.sessionCode) {
    return { kind: 'schedule', label: 'Open schedule →' };
  }

  if (apiTaskId) {
    const done = dues.some((d) => d?.taskId === apiTaskId && d.done);
    if (!done) return { kind: 'task', id: apiTaskId, label: 'Open next task →' };
  }

  // "You're ahead … watch the 27 Principles": the button opens that video, not a task.
  if (/27 principles/i.test(msg)) {
    return {
      kind: 'watch',
      watch: {
        assetKey: 'lep-principles-video',
        title: '27 Principles',
        sub: 'Mental models for unflinching leadership',
      },
      label: 'Watch 27 Principles →',
    };
  }

  // Spare-time suggestions open the list they name.
  if (/c-suite/i.test(msg)) {
    return { kind: 'media', list: 'csuite', label: 'Watch C-Suite stories →' };
  }
  if (/podcast/i.test(msg)) {
    return { kind: 'media', list: 'podcast', label: 'Open podcasts →' };
  }

  const practice = guideContext?.openPractice;
  if (practice?.taskId || practice?.practiceId) {
    return { kind: 'practice', item: practice, label: 'Start practice →' };
  }

  if (guideContext?.journeyNextTask?.id) {
    return { kind: 'task', id: guideContext.journeyNextTask.id, label: 'Open next task →' };
  }

  return null;
}

function openWhisperTarget(nav, target) {
  if (!nav || !target) return;
  if (target.kind === 'task' && target.id) {
    nav.goCourseTask(PROGRAMS.LEP, target.id);
    return;
  }
  if (target.kind === 'schedule') {
    nav.goSchedule?.();
    return;
  }
  if (target.kind === 'practice' && target.item) {
    nav.goPracticeItem?.(target.item);
    return;
  }
  if (target.kind === 'watch' && target.watch) {
    nav.goWatch?.(target.watch);
    return;
  }
  if (target.kind === 'media' && target.list) {
    nav.goEngageMediaList?.(target.list);
  }
}

function DynamicWhisperCard({
  surface,
  guideContext,
  subtitle,
  style,
  nav,
  children,
}) {
  const { whisper, hidden, dismiss } = useILGuideWhisper(surface, guideContext);
  const apiMessage = String(whisper?.message || '').trim();
  const apiTaskId = whisper?.taskId || taskIdFromWhisperId(whisper?.id);
  const apiTaskDone = Boolean(
    apiTaskId &&
      Array.isArray(guideContext?.lepDues) &&
      guideContext.lepDues.some((d) => d?.taskId === apiTaskId && d.done)
  );
  const shown = apiTaskDone ? '' : apiMessage;

  const openTarget = resolveWhisperOpenTarget(guideContext, {
    message: shown,
    apiTaskId: apiTaskDone ? null : apiTaskId,
  });

  if (hidden && !shown) return null;
  if (!shown) return null;

  return (
    <WhisperShell
      message={shown}
      subtitle={subtitle}
      style={style}
      onDismiss={dismiss}
      onOpenNext={openTarget ? () => openWhisperTarget(nav, openTarget) : undefined}
      openNextLabel={openTarget?.label}
    >
      {children}
    </WhisperShell>
  );
}

/**
 * Split only real quotation cards: `"quote" — Author. Coda`
 * Plain nudges (progress, next task) stay as one compact body — no false “— Day 1” author.
 */
/** A sentence starts with a capital, whoever wrote the message (app, server or AI). */
function capFirst(t) {
  const s = String(t || '');
  const i = s.search(/[A-Za-z]/);
  return i < 0 ? s : s.slice(0, i) + s[i].toUpperCase() + s.slice(i + 1);
}

function parseWhisperParts(raw) {
  const parts = splitWhisperParts(raw);
  return { ...parts, quote: capFirst(parts.quote), coda: capFirst(parts.coda), plain: capFirst(parts.plain) };
}

function splitWhisperParts(raw) {
  const text = String(raw || '').trim();
  if (!text) return { quote: '', author: '', coda: '', plain: '' };

  if (text.startsWith('"') || text.startsWith('“')) {
    let m = text.match(/^["“]([\s\S]+?)["”]\s*[—–-]\s*([^.]+)\.\s*([\s\S]*)$/);
    if (m) {
      return { quote: m[1].trim(), author: m[2].trim(), coda: String(m[3] || '').trim(), plain: '' };
    }
    m = text.match(/^["“]([\s\S]+?)["”]\s*[—–-]\s*([\s\S]+)$/);
    if (m) {
      return { quote: m[1].trim(), author: m[2].trim(), coda: '', plain: '' };
    }
    return { quote: text.replace(/^["“]|["”]$/g, ''), author: '', coda: '', plain: '' };
  }

  return { quote: '', author: '', coda: '', plain: text };
}

function WhisperShell({
  message,
  subtitle,
  style,
  onDismiss,
  onOpenNext,
  openNextLabel = 'Open next task →',
  children,
}) {
  const { quote, author, coda, plain } = parseWhisperParts(message);

  return (
    <WhiteCard
      style={[
        {
          marginTop: 12,
          borderRadius: 18,
          paddingVertical: 12,
          paddingHorizontal: 14,
          borderLeftWidth: 3,
          borderLeftColor: G.cta,
          shadowColor: '#113744',
          shadowOpacity: 0.06,
          shadowRadius: 8,
          shadowOffset: { width: 0, height: 3 },
          elevation: 2,
          backgroundColor: G.white,
        },
        style,
      ]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
        <GuideFace size={36} />
        <View style={{ flex: 1, marginLeft: 10, minWidth: 0 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <ILText role="label" color={G.ink} style={{ fontSize: 12, flex: 1, paddingRight: 8 }} numberOfLines={2}>
              IL Guide’s Whisper{subtitle ? ` · ${subtitle}` : ''}
            </ILText>
            {onDismiss ? (
              <Pressable onPress={onDismiss} hitSlop={8} accessibilityLabel="Dismiss whisper">
                <MaterialIcons name="close" size={16} color={G.meta} />
              </Pressable>
            ) : null}
          </View>

          {plain ? (
            <ILText
              role="bodySm"
              color={G.ink}
              style={{
                marginTop: 6,
                fontFamily: IL_FONTS.display,
                fontSize: 15,
                lineHeight: 22,
              }}
            >
              {plain}
            </ILText>
          ) : null}

          {quote ? (
            <Text style={{ marginTop: 8 }}>
              <Text
                style={{
                  fontFamily: IL_FONTS.displayBold,
                  fontSize: 15,
                  lineHeight: 22,
                  color: G.ink,
                }}
              >
                “{quote}”
              </Text>
              {author ? (
                <Text
                  style={{
                    fontFamily: IL_FONTS.displayItalic,
                    fontSize: 15,
                    lineHeight: 22,
                    color: G.meta,
                  }}
                >
                  {' '}— {author}
                </Text>
              ) : null}
            </Text>
          ) : author ? (
            <ILText
              role="bodySm"
              color={G.meta}
              style={{
                marginTop: 4,
                fontFamily: IL_FONTS.displayItalic,
                fontSize: 15,
                lineHeight: 22,
              }}
            >
              — {author}
            </ILText>
          ) : null}

          {coda ? (
            <ILText
              role="bodySm"
              color={G.ink}
              style={{
                marginTop: 6,
                fontFamily: IL_FONTS.display,
                fontSize: 15,
                lineHeight: 22,
              }}
            >
              {coda}
            </ILText>
          ) : null}

          {onOpenNext ? (
            <Pressable onPress={onOpenNext} style={{ marginTop: 8 }}>
              <ILText role="label" color={G.cta} style={[af, { fontSize: 12 }]}>
                {openNextLabel || 'Open next task →'}
              </ILText>
            </Pressable>
          ) : null}
        </View>
      </View>
      {children}
    </WhiteCard>
  );
}

function taskIdFromWhisperId(id) {
  if (!id) return null;
  if (id.startsWith('learn-rec-')) return id.slice('learn-rec-'.length);
  if (id.startsWith('home-progress-')) return id.slice('home-progress-'.length);
  return null;
}
