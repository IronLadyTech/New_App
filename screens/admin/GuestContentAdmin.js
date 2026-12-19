import React, { useEffect, useRef, useState } from 'react';
import { Platform, ScrollView, View } from 'react-native';
import { GUEST_KINDS, GUEST_SLIDE_TARGETS } from '../../constants/cms';
import { MC_OFFER, masterclassRowError, masterclassRowTitle } from '../../constants/masterclassOffer';
import { ARMY_EVENTS_SHEET_EDIT_URL } from '../../constants/armyEventCalendar';
import { uploadCmsFile } from '../../services/cms';
import {
  guestDefaults,
  newGuestItemId,
  removeGuestItem,
  saveGuestItem,
  saveMediaLayout,
  seedGuestItems,
  subscribeToGuestItems,
  swapGuestOrder,
} from '../../services/guestContent';
import { normalLetters } from '../../utils/guestMedia';
import { isPlaced, layoutFor, placeItems } from '../../utils/mediaLayout';
import { A, Btn, Card, Field, H, Input, Notice, Row, Select, T } from './adminUi';
import { AddBox, Pill, Segmented } from './batchHub/cmsBits';
import AppPreview from './AppPreview';
import { DrillForm, EMPTY_DRILL, EMPTY_VIDEO, VideoForm, builtInCount, drillError, isAddOn, videoError } from './GuestAddOnForms';
import MediaPlacement, { placedItems } from './MediaPlacement';
import { OfficePuzzleForm, OfficePuzzlePreview } from './OfficePuzzleForm';
import { EMPTY_PUZZLE, puzzleError } from '../../utils/officePuzzles';

const TABS = [
  { value: GUEST_KINDS.MC_OFFER, label: 'Masterclass dates' },
  { value: GUEST_KINDS.MC_RECORDING, label: 'Masterclass recordings' },
  { value: GUEST_KINDS.HOME_SLIDE, label: 'Home slides' },
  { value: GUEST_KINDS.DAILY_QUESTION, label: 'Daily questions' },
  { value: GUEST_KINDS.PODCAST, label: 'Podcast' },
  { value: GUEST_KINDS.CSUITE, label: 'C-suite talks' },
  { value: GUEST_KINDS.COMMUNITY, label: 'Community videos' },
  { value: GUEST_KINDS.DRILL, label: 'Practice drills' },
  { value: GUEST_KINDS.OFFICE_PUZZLE, label: 'Office puzzles (LEP)' },
  { value: 'events', label: 'Events' },
];

const EMPTY = {
  [GUEST_KINDS.MC_OFFER]: { title: '', date1: '', date2: '', ...MC_OFFER },
  [GUEST_KINDS.MC_RECORDING]: { title: '', url: '', body: '' },
  [GUEST_KINDS.PODCAST]: EMPTY_VIDEO,
  [GUEST_KINDS.CSUITE]: EMPTY_VIDEO,
  [GUEST_KINDS.COMMUNITY]: EMPTY_VIDEO,
  [GUEST_KINDS.DRILL]: EMPTY_DRILL,
  [GUEST_KINDS.OFFICE_PUZZLE]: EMPTY_PUZZLE,
  [GUEST_KINDS.HOME_SLIDE]: { kicker: '', program: '', title: '', body: '', chips: '', cta: '', target: 'mc', url: '', imageUrl: '' },
  [GUEST_KINDS.DAILY_QUESTION]: { title: '', principle: '', optionA: '', optionB: '', optionC: '', optionD: '', answer: 'A', body: '' },
};

const BUILT_IN = {
  [GUEST_KINDS.HOME_SLIDE]: 'slides',
  [GUEST_KINDS.DAILY_QUESTION]: 'questions',
  [GUEST_KINDS.MC_RECORDING]: 'recordings',
  [GUEST_KINDS.PODCAST]: 'podcast episodes',
  [GUEST_KINDS.CSUITE]: 'C-suite talks',
  [GUEST_KINDS.COMMUNITY]: 'community videos',
  [GUEST_KINDS.DRILL]: 'practice drills',
  [GUEST_KINDS.OFFICE_PUZZLE]: 'office puzzles',
};

const ADD_TITLE = {
  [GUEST_KINDS.MC_OFFER]: 'Add the next Masterclass',
  [GUEST_KINDS.HOME_SLIDE]: 'New home slide',
  [GUEST_KINDS.DAILY_QUESTION]: 'New daily question',
  [GUEST_KINDS.MC_RECORDING]: 'New recording',
  [GUEST_KINDS.PODCAST]: 'New podcast episode',
  [GUEST_KINDS.CSUITE]: 'New C-suite talk',
  [GUEST_KINDS.COMMUNITY]: 'New community video',
  [GUEST_KINDS.DRILL]: 'New practice drill',
  [GUEST_KINDS.OFFICE_PUZZLE]: 'New office puzzle',
};

/** The browser's own date and time pickers (the CMS is web only). */
function PickInput({ type, label, value, onChange }) {
  return React.createElement('input', {
    type,
    'aria-label': label,
    value: value || '',
    onChange: (e) => onChange(e.target.value),
    style: {
      border: `1px solid ${A.line}`,
      borderRadius: 8,
      padding: '9px 10px',
      fontFamily: 'inherit',
      fontSize: 14,
      color: A.ink,
      background: '#fff',
      minHeight: 40,
      boxSizing: 'border-box',
      width: type === 'date' ? 170 : 120,
    },
  });
}

const dayAfter = (iso) => {
  const t = Date.parse(`${iso}T00:00:00Z`);
  return Number.isFinite(t) ? new Date(t + 86400000).toISOString().slice(0, 10) : '';
};

/** Every text in normal letters, so what is pasted from YouTube takes the app's own font. */
const inNormalLetters = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'string' ? normalLetters(v) : v]));

const NOUN = { [GUEST_KINDS.CSUITE]: 'talk', [GUEST_KINDS.PODCAST]: 'episode' };
const WHERE_OPTIONS = [
  { value: false, label: 'Only in “See all”' },
  { value: true, label: 'On Home too' },
];

const ANSWER_OPTIONS = ['A', 'B', 'C', 'D'].map((k) => ({ value: k, label: `Option ${k}` }));

function pickFile(accept, onFile) {
  if (typeof document === 'undefined') return;
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = accept;
  input.onchange = () => input.files?.[0] && onFile(input.files[0]);
  input.click();
}

/**
 * Guest app content CX can change without a new app release: Masterclass recordings
 * and the home slides (cms_guest), plus a pointer to the events sheet. The phone on the
 * right is the real guest app and reloads after every save.
 */
export default function GuestContentAdmin({ canEdit }) {
  const [tab, setTab] = useState(GUEST_KINDS.MC_RECORDING);
  const [rows, setRows] = useState([]);
  const [draft, setDraft] = useState(EMPTY[GUEST_KINDS.MC_RECORDING]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const [savedAt, setSavedAt] = useState(0);
  const [loadedKind, setLoadedKind] = useState(null); // whose rows are on the page
  const [adding, setAdding] = useState(false); // talks and episodes: the lists first, the form on request
  const page = useRef(null);
  const [layouts, setLayouts] = useState(null); // null until read: nothing is moved before that

  const kind = tab === 'events' ? null : tab;
  const isPuzzle = kind === GUEST_KINDS.OFFICE_PUZZLE;
  useEffect(() => {
    setMsg(null);
    setAdding(false);
    if (!kind) return undefined;
    setDraft(EMPTY[kind]);
    const show = (items) => {
      setRows(items);
      setLoadedKind(kind);
    };
    return subscribeToGuestItems(kind, show, (e) => setMsg({ tone: 'error', text: e?.message || 'Could not load.' }));
  }, [kind]);

  useEffect(
    () => subscribeToGuestItems(GUEST_KINDS.MEDIA_LAYOUT, setLayouts, (e) => setMsg({ tone: 'error', text: e?.message || 'Could not load.' })),
    []
  );

  const placed = isPlaced(kind);
  const placeReady = placed && layouts && loadedKind === kind;
  const layout = layoutFor(layouts, kind);

  const set = (patch) => setDraft((d) => ({ ...d, ...inNormalLetters(patch) }));
  const saved = (text) => {
    setMsg({ tone: 'ok', text });
    setSavedAt(Date.now());
  };
  const run = async (fn, okText) => {
    setBusy(true);
    setMsg(null);
    try {
      await fn();
      saved(okText);
    } catch (e) {
      setMsg({ tone: 'error', text: e?.message || 'Not saved. Try again.' });
    } finally {
      setBusy(false);
    }
  };

  const save = () => {
    const isDates = kind === GUEST_KINDS.MC_OFFER;
    if (isDates) {
      const wrong = masterclassRowError(draft);
      if (wrong) return setMsg({ tone: 'error', text: wrong });
      const mine = `${draft.date1} ${draft.start1}`;
      const dated = new Date(`${draft.date1}T${draft.start1}:00+05:30`).getTime();
      if (dated <= Date.now()) return setMsg({ tone: 'error', text: 'That Masterclass has already started. Pick a coming date.' });
      if (rows.some((r) => r.id !== draft.id && `${r.date1} ${r.start1}` === mine)) {
        return setMsg({ tone: 'error', text: 'This date is already in the list. Edit that one instead.' });
      }
    } else if (isPuzzle) {
      const wrong = loadedKind === kind ? puzzleError(draft) : 'The list is still loading. Try again in a moment.';
      if (wrong) return setMsg({ tone: 'error', text: wrong });
    } else if (!draft.title.trim()) {
      return setMsg({ tone: 'error', text: kind === GUEST_KINDS.DAILY_QUESTION ? 'Write the question first.' : 'Give it a title first.' });
    }
    if (isAddOn(kind)) {
      const wrong = kind === GUEST_KINDS.DRILL ? drillError(draft) : videoError(kind, draft);
      if (wrong) return setMsg({ tone: 'error', text: wrong });
      if (placed && !placeReady) return setMsg({ tone: 'error', text: 'The list is still loading. Try again in a moment.' });
      if (draft.cutBusy) return setMsg({ tone: 'error', text: 'The background is still being removed. Save when she appears in the picture.' });
    }
    if (kind === GUEST_KINDS.DAILY_QUESTION) {
      const filled = ['A', 'B', 'C', 'D'].filter((k) => String(draft[`option${k}`] || '').trim());
      if (filled.length < 2) return setMsg({ tone: 'error', text: 'Add at least two answer options.' });
      if (!String(draft[`option${draft.answer}`] || '').trim()) {
        return setMsg({ tone: 'error', text: `The right answer is option ${draft.answer}, but that option is empty.` });
      }
    }
    if (kind === GUEST_KINDS.MC_RECORDING && !draft.url.trim()) {
      return setMsg({ tone: 'error', text: 'Paste the recording link (YouTube, Zoom or Drive).' });
    }
    if (kind === GUEST_KINDS.HOME_SLIDE && draft.target === 'link' && !draft.url.trim()) {
      return setMsg({ tone: 'error', text: 'Paste the link the button should open.' });
    }
    const chips =
      kind === GUEST_KINDS.HOME_SLIDE
        ? String(draft.chips || '').split(',').map((c) => c.trim()).filter(Boolean)
        : undefined;
    const places = rows.map((r) => r.order ?? 0);
    const newestFirst = isAddOn(kind) && kind !== GUEST_KINDS.DRILL;
    const order = draft.id ? draft.order : !places.length ? 0 : newestFirst ? Math.min(...places) - 1 : Math.max(...places) + 1;
    return run(async () => {
      // Her first own puzzle joins the built-in ones instead of replacing them.
      const firstPuzzle = isPuzzle && !draft.id && !rows.length;
      if (firstPuzzle) await seedGuestItems(kind);
      // Her new cut-out is uploaded only now, so pictures she was not saved with are never stored.
      const { cut, cutBusy, onHome, ...fields } = draft;
      if (cut) {
        fields.cutUrl = (await uploadCmsFile(cut.file, 'GUEST')).url;
        fields.cutRatio = Math.round(cut.ratio * 1000) / 1000;
      }
      const item = {
        ...fields,
        kind,
        order: firstPuzzle ? builtIn.length : order,
        title: isDates ? masterclassRowTitle(draft) : draft.title.trim(),
        url: String(draft.url || '').trim(),
        ...(chips ? { chips } : {}),
      };
      if (placed && !draft.id) {
        // Saved with her place, so a new one is never on Home unless staff chose that.
        const id = newGuestItemId();
        const home = placeItems(placedItems(kind, rows), layout).home.map((x) => x.assetKey);
        await saveMediaLayout(kind, { home: onHome ? [`cms:${id}`, ...home] : home, hidden: layout.hidden }, { ...item, id, isNew: true });
      } else {
        await saveGuestItem(item);
      }
      setDraft(EMPTY[kind]);
      setAdding(false);
      if (placed) page.current?.scrollTo?.({ y: 0, animated: true });
    }, placed && !draft.id ? (draft.onHome ? 'Added. It is first on Home.' : 'Added. It is in “See all”. Press “Put on Home” below if you want it on Home too.') : isPuzzle ? (draft.id ? 'Saved. LEP members see it within a few minutes.' : 'Added. LEP members see it when its day comes, or with “Give me another”.') : draft.id ? 'Saved — the phone shows it now.' : 'Added — guests see it now.');
  };

  const edit = (r) =>
    setDraft({ ...EMPTY[kind], ...inNormalLetters(r), chips: Array.isArray(r.chips) ? r.chips.join(', ') : r.chips || '' });

  const move = (i, dir) => {
    const other = rows[i + dir];
    if (other) run(() => swapGuestOrder(rows[i], other), 'Order saved.');
  };

  // Dates list themselves, latest first; everything else keeps the order CX chose.
  const list =
    kind === GUEST_KINDS.MC_OFFER
      ? [...rows].sort((a, b) => `${b.date1} ${b.start1}`.localeCompare(`${a.date1} ${a.start1}`))
      : rows;
  const builtIn = kind ? guestDefaults(kind) : [];

  return (
    <ScrollView ref={page} contentContainerStyle={{ padding: 24 }}>
      <H>Guest app</H>
      <T size={13} color={A.muted} style={{ marginTop: 4, marginBottom: 14, maxWidth: 640 }}>
        {isPuzzle ? 'The one-minute office puzzle on the LEP Learn page, for registered and enrolled members.' : 'What women see before they join a program.'} Changes show in the app straight away — no new app version needed.
      </T>
      <Segmented options={TABS} value={tab} onChange={setTab} />

      <Row gap={24} style={{ marginTop: 16, alignItems: 'flex-start' }}>
        <View style={{ flex: 1, minWidth: 360 }}>
          {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}

          {tab === 'events' ? (
            <Card style={{ padding: 16 }}>
              <T size={15} weight="bold">Events come from the Army event sheet</T>
              <T size={13} color={A.muted} style={{ marginTop: 6, lineHeight: 19 }}>
                Guests see the upcoming events as one list on Engage → Events, then the past ones. It is the same sheet
                enrolled learners' events come from, so add or change an event there and both apps update within 15
                minutes.
              </T>
              <T size={15} weight="bold" style={{ marginTop: 14 }}>Who can see an event</T>
              <T size={13} color={A.muted} style={{ marginTop: 6, lineHeight: 19 }}>
                Everyone, unless the event's cell says otherwise. Write "members only" in the cell to hide it from guests.
                Cells with "community", "graduation", "batch", "alumni" or "private" are hidden from guests too. Write
                "open to all" to show such an event to guests anyway. Members still see every event.
              </T>
              <T size={15} weight="bold" style={{ marginTop: 14 }}>Register button</T>
              <T size={13} color={A.muted} style={{ marginTop: 6, lineHeight: 19 }}>
                Paste a link (Zoom, form or ticket page) in the event's cell and guests get a Register button for it.
                Every upcoming event already has Add to my calendar.
              </T>
              {Platform.OS === 'web' ? (
                <Btn
                  label="Open the event sheet ↗"
                  small
                  style={{ marginTop: 12, alignSelf: 'flex-start' }}
                  onPress={() => window.open(ARMY_EVENTS_SHEET_EDIT_URL, '_blank', 'noopener')}
                />
              ) : null}
            </Card>
          ) : (
            <>
              {kind === GUEST_KINDS.MC_OFFER ? (
                <Notice tone="neutral">
                  The app sells the soonest Masterclass below that has not started, and moves to the next one by itself.
                  With none entered, it shows the next weekly class (Tuesday and Wednesday, or Friday and Saturday) at {MC_OFFER.price}. If a batch does not run or moves, add the right dates here. Keep the booking page the same: this does not change that page.
                </Notice>
              ) : isAddOn(kind) ? (
                <Notice tone="neutral">
                  {placed ? `Choose which ${NOUN[kind]}s slide on Home and which are only in “See all”. You can also remove the ones built into the app, and bring them back later.` : `The app has ${builtInCount(kind)} built-in ${BUILT_IN[kind]}. What you add here joins them, in the same design. ${kind === GUEST_KINDS.DRILL ? 'Guests see new drills after the built-in five.' : kind === GUEST_KINDS.COMMUNITY ? 'Guests see the newest one first.' : 'Guests and members see the newest one first.'}`}
                </Notice>
              ) : !rows.length ? (
                <Notice tone="neutral">
                  {`The app is showing its ${builtIn.length} built-in ${BUILT_IN[kind]}.`}
                  {!canEdit ? '' : isPuzzle ? ' Add your own and it joins them, or copy them in to edit, hide or remove them.' : ' Start from those to edit them, or add your own — once you add any, the app shows only yours.'}
                </Notice>
              ) : null}
              {canEdit && !rows.length && kind !== GUEST_KINDS.MC_OFFER && !isAddOn(kind) ? (
                <Btn
                  label="Start from what's in the app"
                  kind="ghost"
                  small
                  loading={busy}
                  style={{ alignSelf: 'flex-start', marginBottom: 12 }}
                  onPress={() => run(() => seedGuestItems(kind), 'Copied in — edit them below.')}
                />
              ) : null}

              {canEdit && placed && !adding && !draft.id ? (
                <Btn label={`Add a new ${NOUN[kind]}`} style={{ alignSelf: 'flex-start' }} onPress={() => setAdding(true)} />
              ) : canEdit ? (
                <AddBox
                  title={
                    draft.id
                      ? 'Edit'
                      : ADD_TITLE[kind]
                  }
                >
                  {kind === GUEST_KINDS.MC_OFFER ? (
                    <>
                      {[1, 2].map((n) => (
                        <Field key={n} label={`Evening ${n}`} hint={n === 2 ? 'India time' : undefined}>
                          <Row gap={8} style={{ alignItems: 'center', flexWrap: 'wrap' }}>
                            <PickInput
                              type="date"
                              label={`Evening ${n} date`}
                              value={draft[`date${n}`]}
                              // Evening 2 is nearly always the next day, so fill it in.
                              onChange={(v) => set(n === 1 ? { date1: v, date2: dayAfter(v) } : { date2: v })}
                            />
                            <PickInput type="time" label={`Evening ${n} starts`} value={draft[`start${n}`]} onChange={(v) => set({ [`start${n}`]: v })} />
                            <T size={13} color={A.muted}>to</T>
                            <PickInput type="time" label={`Evening ${n} ends`} value={draft[`end${n}`]} onChange={(v) => set({ [`end${n}`]: v })} />
                          </Row>
                        </Field>
                      ))}
                      <Row gap={12} style={{ flexWrap: 'wrap' }}>
                        <Field label="Price" style={{ flex: 1, minWidth: 140 }}>
                          <Input value={draft.price} onChangeText={(v) => set({ price: v })} placeholder="₹129" />
                        </Field>
                        <Field label="Old price, crossed out (optional)" style={{ flex: 1, minWidth: 200 }}>
                          <Input value={draft.was} onChangeText={(v) => set({ was: v })} placeholder="₹499" />
                        </Field>
                      </Row>
                      <Field label="Booking link" hint="Where “Book my seat” takes her">
                        <Input value={draft.url} onChangeText={(v) => set({ url: v })} placeholder="https://…" autoCapitalize="none" />
                      </Field>
                    </>
                  ) : isPuzzle ? (
                    <OfficePuzzleForm draft={draft} set={set} />
                  ) : kind === GUEST_KINDS.DRILL ? (
                    <DrillForm draft={draft} set={set} />
                  ) : isAddOn(kind) ? (
                    <VideoForm
                      kind={kind}
                      draft={draft}
                      set={set}
                      busy={busy}
                      pickFile={pickFile}
                      onUpload={(field) =>
                        pickFile('image/*', (file) =>
                          run(async () => {
                            const { url } = await uploadCmsFile(file, 'GUEST');
                            set({ [field]: url });
                          }, `${file.name} uploaded. Press Save to use it.`)
                        )
                      }
                    />
                  ) : kind === GUEST_KINDS.DAILY_QUESTION ? (
                    <>
                      <T size={12} color={A.muted} style={{ marginBottom: 10, lineHeight: 17 }}>
                        Guests get one question a day, in this list's order (top first), then it starts again. A right
                        answer shows "Well done" with your explanation; a wrong one gets one more try, then the right
                        answer is shown with the explanation.
                      </T>
                      <Field label="Question">
                        <Input value={draft.title} onChangeText={(v) => set({ title: v })} multiline rows={3} placeholder="Your project saved the company ₹1.4 Cr…" />
                      </Field>
                      <Field label="Principle" hint="Shown on the card, e.g. Projection, Shameless pitching">
                        <Input value={draft.principle} onChangeText={(v) => set({ principle: v })} placeholder="Projection" />
                      </Field>
                      {['A', 'B', 'C', 'D'].map((k) => (
                        <Field key={k} label={`Option ${k}${k === 'D' || k === 'C' ? ' (optional)' : ''}`}>
                          <Input value={draft[`option${k}`]} onChangeText={(v) => set({ [`option${k}`]: v })} />
                        </Field>
                      ))}
                      <Field label="Right answer">
                        <Select value={draft.answer} onChange={(v) => set({ answer: v })} options={ANSWER_OPTIONS} />
                      </Field>
                      <Field label="Why it is right" hint="Shown after she answers — one or two sentences">
                        <Input value={draft.body} onChangeText={(v) => set({ body: v })} multiline rows={3} />
                      </Field>
                    </>
                  ) : kind === GUEST_KINDS.MC_RECORDING ? (
                    <>
                      <Field label="Title" hint="Shown on the button, e.g. “Day 1 recording”">
                        <Input value={draft.title} onChangeText={(v) => set({ title: v })} placeholder="Day 1 recording" />
                      </Field>
                      <Field label="Recording link" hint="YouTube, Zoom or Drive — it plays inside the app">
                        <Input value={draft.url} onChangeText={(v) => set({ url: v })} placeholder="https://youtu.be/…" autoCapitalize="none" />
                      </Field>
                      <Field label="Small line under it (optional)">
                        <Input value={draft.body} onChangeText={(v) => set({ body: v })} placeholder="Plays here in the app" />
                      </Field>
                    </>
                  ) : (
                    <>
                      <Row gap={12} style={{ flexWrap: 'wrap' }}>
                        <Field label="Small label on top" style={{ flex: 1, minWidth: 160 }}>
                          <Input value={draft.kicker} onChangeText={(v) => set({ kicker: v })} placeholder="Start here" />
                        </Field>
                        <Field label="Program name" style={{ flex: 1, minWidth: 160 }}>
                          <Input value={draft.program} onChangeText={(v) => set({ program: v })} placeholder="Masterclass (MC)" />
                        </Field>
                      </Row>
                      <Field label="Headline">
                        <Input value={draft.title} onChangeText={(v) => set({ title: v })} placeholder="Two evenings that change how you see your career." />
                      </Field>
                      <Field label="Text">
                        <Input value={draft.body} onChangeText={(v) => set({ body: v })} multiline rows={3} />
                      </Field>
                      <Field label="Tags" hint="Separate with commas, e.g. 2 evenings · live, 4 of 27 principles">
                        <Input value={draft.chips} onChangeText={(v) => set({ chips: v })} />
                      </Field>
                      <Row gap={12} style={{ flexWrap: 'wrap' }}>
                        <Field label="Button text" style={{ flex: 1, minWidth: 160 }}>
                          <Input value={draft.cta} onChangeText={(v) => set({ cta: v })} placeholder="Explore Masterclass" />
                        </Field>
                        <Field label="Button opens" style={{ flex: 1, minWidth: 200 }}>
                          <Select value={draft.target} onChange={(v) => set({ target: v })} options={GUEST_SLIDE_TARGETS} />
                        </Field>
                      </Row>
                      {draft.target === 'link' ? (
                        <Field label="Link">
                          <Input value={draft.url} onChangeText={(v) => set({ url: v })} placeholder="https://…" autoCapitalize="none" />
                        </Field>
                      ) : null}
                      <Row gap={8} style={{ alignItems: 'center', marginBottom: 10 }}>
                        <Btn
                          label={draft.imageUrl ? 'Change photo' : 'Upload a photo (optional)'}
                          kind="ghost"
                          small
                          loading={busy}
                          onPress={() =>
                            pickFile('image/*', (file) =>
                              run(async () => {
                                const { url } = await uploadCmsFile(file, 'GUEST');
                                set({ imageUrl: url });
                              }, `${file.name} uploaded — press Save to use it.`)
                            )
                          }
                        />
                        {draft.imageUrl ? <Btn label="Remove photo" kind="ghost" small onPress={() => set({ imageUrl: '' })} /> : null}
                      </Row>
                    </>
                  )}
                  {placed && !draft.id ? (
                    <Field label="Where to show it">
                      <Segmented options={WHERE_OPTIONS} value={Boolean(draft.onHome)} onChange={(v) => set({ onHome: v })} />
                    </Field>
                  ) : null}
                  <Row gap={8}>
                    <Btn label={draft.id ? 'Save changes' : 'Add'} onPress={save} loading={busy} />
                    {draft.id ? (
                      <Btn label="Cancel edit" kind="ghost" onPress={() => setDraft(EMPTY[kind])} />
                    ) : placed ? (
                      <Btn label="Cancel" kind="ghost" onPress={() => { setDraft(EMPTY[kind]); setAdding(false); }} />
                    ) : null}
                  </Row>
                </AddBox>
              ) : null}

              {placeReady ? (
                <MediaPlacement
                  noun={NOUN[kind]}
                  items={placedItems(kind, rows)}
                  layout={layout}
                  canEdit={canEdit}
                  busy={busy}
                  onSave={(next, row, text) => run(() => saveMediaLayout(kind, next, row), text)}
                  onEdit={(r) => {
                    edit(r);
                    page.current?.scrollTo?.({ y: 0, animated: true });
                  }}
                  onWarn={(text) => {
                    setMsg({ tone: 'error', text });
                    page.current?.scrollTo?.({ y: 0, animated: true });
                  }}
                  onDelete={(r) => {
                    if (typeof window === 'undefined' || window.confirm(`Delete “${normalLetters(r.title)}” for good? This cannot be undone.`)) {
                      run(() => removeGuestItem(r.id), 'Deleted.');
                    }
                  }}
                />
              ) : null}
              {(placed ? [] : list).map((r, i) => (
                <Card key={r.id} style={{ marginBottom: 8, padding: 12, opacity: r.published === false ? 0.55 : 1 }}>
                  <Row gap={8} style={{ alignItems: 'center', flexWrap: 'wrap' }}>
                    <T size={12} color={A.muted}>{i + 1}.</T>
                    <View style={{ flex: 1, minWidth: 200 }}>
                      <T size={14} weight="semibold">{normalLetters(r.title)}</T>
                      <T size={12} color={A.muted} numberOfLines={1}>
                        {kind === GUEST_KINDS.HOME_SLIDE
                          ? `${r.program || ''} · button: ${r.cta || '—'} → ${GUEST_SLIDE_TARGETS.find((t) => t.value === r.target)?.label || r.target}`
                          : kind === GUEST_KINDS.MC_OFFER
                            ? `${r.price || MC_OFFER.price} · ${r.start1}–${r.end1}, then ${r.start2}–${r.end2} · ${r.url || MC_OFFER.url}`
                            : kind === GUEST_KINDS.DAILY_QUESTION
                              ? `${r.principle || 'Principle'} · answer ${r.answer || '?'}`
                              : isPuzzle
                                ? `${r.topic || ''} · ${r.type === 'order' ? 'put in order' : `best answer ${r.answer}`}`
                              : kind === GUEST_KINDS.DRILL
                                ? `${r.minutes || 3} min · ${[1, 2, 3, 4].filter((n) => r[`step${n}`]).length} steps`
                                : isAddOn(kind)
                                  ? `${[r.who, r.role].filter(Boolean).map(normalLetters).join(', ')} · ${r.minutes || '?'} min · ${r.url}`
                                  : r.url}
                      </T>
                    </View>
                    {kind === GUEST_KINDS.MC_OFFER && new Date(`${r.date1}T${r.start1}:00+05:30`).getTime() <= Date.now() ? (
                      <Pill label="Over" tone="lock" />
                    ) : r.published === false ? <Pill label="Hidden" tone="lock" /> : <Pill label="Live" tone="ok" />}
                    {canEdit ? (
                      <>
                        {kind === GUEST_KINDS.MC_OFFER ? null : (
                          <>
                            <Btn label="↑" kind="ghost" small disabled={i === 0} onPress={() => move(i, -1)} />
                            <Btn label="↓" kind="ghost" small disabled={i === rows.length - 1} onPress={() => move(i, 1)} />
                          </>
                        )}
                        <Btn label="Edit" kind="ghost" small onPress={() => edit(r)} />
                        <Btn
                          label={r.published === false ? 'Show' : 'Hide'}
                          kind="ghost"
                          small
                          onPress={() =>
                            run(
                              () => saveGuestItem({ id: r.id, published: r.published === false }),
                              r.published === false ? 'Showing it again.' : isPuzzle ? 'Hidden from LEP members.' : 'Hidden from guests.'
                            )
                          }
                        />
                        <Btn
                          label="Remove"
                          kind="ghost"
                          small
                          onPress={() => {
                            if (typeof window === 'undefined' || window.confirm(`Remove “${r.title}”?`)) {
                              run(() => removeGuestItem(r.id), 'Removed.');
                            }
                          }}
                        />
                      </>
                    ) : null}
                  </Row>
                </Card>
              ))}
            </>
          )}
        </View>

        {isPuzzle ? <OfficePuzzlePreview draft={draft} /> : <AppPreview
          guestTier={tab === GUEST_KINDS.MC_RECORDING ? 'mc' : 'explore'}
          focus={tab === 'events' ? { to: 'engage' } : null}
          version={`${tab}|${savedAt}`}
        />}
      </Row>
    </ScrollView>
  );
}
