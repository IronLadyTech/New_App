import React from 'react';
import { Image, View } from 'react-native';
import { GUEST_KINDS } from '../../constants/cms';
import { COMMUNITY_VIDEOS, CSUITE_HOME, DRILLS, EPISODES } from '../guest/guestData';
import { cleanYoutubeUrl, DRILL_STEP_NUMBERS } from '../../utils/guestMedia';
import { A, Btn, Field, Input, Row, Select, T } from './adminUi';
import SpeakerCutout from './SpeakerCutout';

/**
 * CMS → Guest app: the forms for what joins the app's built-in lists (podcast episodes, C-suite
 * talks, community videos, practice drills). utils/guestMedia.js turns a saved row into an item.
 */
const BUILT_IN = {
  [GUEST_KINDS.PODCAST]: EPISODES,
  [GUEST_KINDS.CSUITE]: CSUITE_HOME,
  [GUEST_KINDS.COMMUNITY]: COMMUNITY_VIDEOS,
  [GUEST_KINDS.DRILL]: DRILLS,
};
export const isAddOn = (kind) => Boolean(BUILT_IN[kind]);
export const builtInItems = (kind) => BUILT_IN[kind];
export const builtInCount = (kind) => BUILT_IN[kind].length;

export const EMPTY_VIDEO = { title: '', who: '', role: '', url: '', minutes: '', body: '', imageUrl: '', cutUrl: '' };
export const EMPTY_DRILL = {
  title: '',
  minutes: '3',
  body: '',
  ...Object.fromEntries(DRILL_STEP_NUMBERS.flatMap((n) => [[`step${n}`, ''], [`how${n}`, ''], [`mode${n}`, 'say'], [`secs${n}`, '20']])),
};

const MODES = [
  { value: 'say', label: 'Say it out loud (clock)' },
  { value: 'hold', label: 'Hold a pose (clock)' },
  { value: 'breathe', label: 'Breathe (clock)' },
  { value: 'hush', label: 'Stay silent (clock)' },
  { value: 'write', label: 'Write an answer' },
];

/** What stops a save, in plain words; nothing when it is fine. */
export function videoError(kind, d) {
  if (kind !== GUEST_KINDS.COMMUNITY && !d.who.trim()) return 'Add the name of the speaker.';
  if (!cleanYoutubeUrl(d.url)) return 'Paste a YouTube link. Only YouTube videos play in this list.';
  if (!(Number(d.minutes) > 0)) return 'Add how many minutes the video is. The app shows it on the card.';
  return '';
}

export function drillError(d) {
  if (!(Number(d.minutes) > 0)) return 'Add how many minutes the drill takes.';
  if (!DRILL_STEP_NUMBERS.some((n) => d[`step${n}`].trim())) return 'Add at least one step.';
  const bad = DRILL_STEP_NUMBERS.find((n) => d[`step${n}`].trim() && d[`mode${n}`] !== 'write' && !(Number(d[`secs${n}`]) >= 5));
  return bad ? `Step ${bad}: the clock needs at least 5 seconds.` : '';
}

const HINTS = {
  [GUEST_KINDS.PODCAST]: ['The one notch up', 'Global technology leader'],
  [GUEST_KINDS.CSUITE]: ['Stop jumping to solutions', 'Product'],
  [GUEST_KINDS.COMMUNITY]: ['The day Indra Nooyi came', '100BM and LEP'],
};

export function VideoForm({ kind, draft, set, busy, onUpload, pickFile }) {
  const [titleHint, roleHint] = HINTS[kind];
  const picture = (field, label, hint, ratio) => (
    <Field label={label} hint={hint}>
      <Row gap={10} style={{ alignItems: 'center' }}>
        {draft[field] ? <Image source={{ uri: draft[field] }} style={{ width: 56 * ratio, height: 56, borderRadius: 6, backgroundColor: A.line }} resizeMode="contain" /> : null}
        <Btn label={draft[field] ? 'Change picture' : 'Upload a picture'} kind="ghost" small loading={busy} onPress={() => onUpload(field)} />
        {draft[field] ? <Btn label="Remove" kind="ghost" small onPress={() => set({ [field]: '' })} /> : null}
      </Row>
    </Field>
  );
  return (
    <>
      <Field label="Title">
        <Input value={draft.title} onChangeText={(v) => set({ title: v })} placeholder={titleHint} />
      </Field>
      <Row gap={12} style={{ flexWrap: 'wrap' }}>
        <Field label={kind === GUEST_KINDS.COMMUNITY ? 'Who or which program' : 'Speaker'} style={{ flex: 1, minWidth: 160 }}>
          <Input value={draft.who} onChangeText={(v) => set({ who: v })} placeholder={kind === GUEST_KINDS.COMMUNITY ? roleHint : 'Full name'} />
        </Field>
        {kind === GUEST_KINDS.COMMUNITY ? null : (
          <Field label="What she does" style={{ flex: 1, minWidth: 160 }}>
            <Input value={draft.role} onChangeText={(v) => set({ role: v })} placeholder={roleHint} />
          </Field>
        )}
      </Row>
      <Row gap={12} style={{ flexWrap: 'wrap' }}>
        <Field label="YouTube link" style={{ flex: 2, minWidth: 220 }}>
          <Input value={draft.url} onChangeText={(v) => set({ url: v })} placeholder="https://youtu.be/…" autoCapitalize="none" />
        </Field>
        <Field label="Length in minutes" style={{ flex: 1, minWidth: 120 }}>
          <Input value={String(draft.minutes ?? '')} onChangeText={(v) => set({ minutes: v.replace(/[^0-9]/g, '') })} placeholder="45" />
        </Field>
      </Row>
      <Field label="What she takes away (optional)" hint="One point on each line. The first one shows in the list.">
        <Input value={draft.body} onChangeText={(v) => set({ body: v })} multiline rows={3} />
      </Field>
      {picture('imageUrl', 'Cover picture (optional)', 'Wide, 16:9. Without one, the app uses the picture from YouTube.', 16 / 9)}
      {kind === GUEST_KINDS.CSUITE
        ? <SpeakerCutout draft={draft} set={set} pickFile={pickFile} />
        : null}
    </>
  );
}

export function DrillForm({ draft, set }) {
  return (
    <>
      <Row gap={12} style={{ flexWrap: 'wrap' }}>
        <Field label="Name of the drill" style={{ flex: 2, minWidth: 200 }}>
          <Input value={draft.title} onChangeText={(v) => set({ title: v })} placeholder="Own the silence" />
        </Field>
        <Field label="Minutes" style={{ flex: 1, minWidth: 100 }}>
          <Input value={String(draft.minutes ?? '')} onChangeText={(v) => set({ minutes: v.replace(/[^0-9]/g, '') })} placeholder="3" />
        </Field>
      </Row>
      <Field label="One line about it" hint="Shown large when she opens it on Home">
        <Input value={draft.body} onChangeText={(v) => set({ body: v })} placeholder="Say your number. Then stop talking." />
      </Field>
      {DRILL_STEP_NUMBERS.map((n) => (
        <View key={n} style={{ borderTopWidth: 1, borderTopColor: A.line, paddingTop: 12, marginTop: 4 }}>
          <T size={13} weight="bold" style={{ marginBottom: 6 }}>{`Step ${n}${n > 1 ? ' (optional)' : ''}`}</T>
          <Row gap={12} style={{ flexWrap: 'wrap' }}>
            <Field label="Step" style={{ flex: 2, minWidth: 180 }}>
              <Input value={draft[`step${n}`]} onChangeText={(v) => set({ [`step${n}`]: v })} placeholder="Say your number" />
            </Field>
            <Field label="She will" style={{ flex: 1, minWidth: 170 }}>
              <Select value={draft[`mode${n}`]} onChange={(v) => set({ [`mode${n}`]: v })} options={MODES} />
            </Field>
            {draft[`mode${n}`] === 'write' ? null : (
              <Field label="Seconds" style={{ width: 90 }}>
                <Input value={String(draft[`secs${n}`] ?? '')} onChangeText={(v) => set({ [`secs${n}`]: v.replace(/[^0-9]/g, '') })} />
              </Field>
            )}
          </Row>
          <Field label="How to do it">
            <Input value={draft[`how${n}`]} onChangeText={(v) => set({ [`how${n}`]: v })} placeholder="Clearly, with no explanation." />
          </Field>
        </View>
      ))}
    </>
  );
}
