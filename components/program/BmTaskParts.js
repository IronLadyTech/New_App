import React, { useMemo, useRef, useState } from 'react';
import { Platform, ScrollView, TextInput, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G, af } from '../../constants/guestTheme';
import { DELTA_STITCH_BORDER } from '../../constants/deltaTableTemplate';
import ILText from '../il/ILText';
import Pressable from '../il/Press';
import { OutlineCta } from '../../screens/lep/LepBits';
import { useBmDraft } from '../../hooks/useBmDraft';
import { bmAnswers, bmStepDone, fillBmBlanks, readBmValue, writeBmValue } from '../../utils/bmTaskForms';
import { openLink } from '../../utils/openLink';
import BrandVideoRecordPanel from './BrandVideoRecordPanel';
import BrandVideoTeleprompter from './BrandVideoTeleprompter';

/**
 * The working parts of the 100BM tasks from Wk2 to Graduation, drawn like the Milestone Table
 * and ERRC screens: cream page, white cards, one part at a time. Copy is in constants/bmTaskFlow.js.
 */

const SURFACE_DIM = '#FAF9F2';
const DONE_GREEN = '#0B7A55';
const card = {
  borderRadius: 12,
  borderWidth: 1,
  borderColor: DELTA_STITCH_BORDER,
  backgroundColor: G.white,
  padding: 16,
};
const inputStyle = {
  fontFamily: IL_FONTS.regular,
  fontSize: 15,
  lineHeight: 22,
  color: G.ink,
  borderWidth: 1,
  borderColor: DELTA_STITCH_BORDER,
  borderRadius: 8,
  paddingHorizontal: 12,
  paddingVertical: 10,
  backgroundColor: SURFACE_DIM,
  ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : null),
};

function BoxField({ label, hint, optional, value, onChangeText, onFocus, minHeight = 84, first }) {
  return (
    <View style={{ marginTop: first ? 12 : 18 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
        <ILText role="label" color={G.dark} style={{ flex: 1, fontSize: 14, lineHeight: 20, fontFamily: IL_FONTS.semibold }}>
          {label}
        </ILText>
        {optional ? (
          <ILText role="label" color={G.meta} style={{ fontSize: 12, lineHeight: 20 }}>
            Optional
          </ILText>
        ) : null}
      </View>
      {hint ? (
        <ILText role="bodySm" color={G.meta} style={{ fontSize: 13, lineHeight: 18, marginTop: 2 }}>
          {hint}
        </ILText>
      ) : null}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        onFocus={onFocus}
        placeholder="Write here"
        placeholderTextColor="#64748B"
        accessibilityLabel={label}
        multiline
        textAlignVertical="top"
        style={[inputStyle, { marginTop: 8, minHeight }]}
      />
    </View>
  );
}

function DraftNote({ savedAt }) {
  if (!savedAt) return null;
  return (
    <ILText role="bodySm" color={G.meta} style={{ marginTop: 10, fontSize: 12 }}>
      Draft saved on this device ·{' '}
      {new Date(savedAt).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}
    </ILText>
  );
}

/** What she already wrote in an earlier task: closed to start, opens to read while she works. */
export function BmEarlierWork({ title, groups }) {
  const [open, setOpen] = useState(false);
  if (!groups?.length) return null;
  return (
    <View style={{ marginTop: 12, borderRadius: 12, borderWidth: 1, borderColor: DELTA_STITCH_BORDER, backgroundColor: G.white, overflow: 'hidden' }}>
      <Pressable
        onPress={() => setOpen((v) => !v)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={{ minHeight: 56, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}
      >
        <MaterialIcons name="history-edu" size={22} color={G.dark} />
        <View style={{ flex: 1, paddingVertical: 10 }}>
          <ILText role="label" color={G.dark} style={{ fontSize: 15 }}>
            {title}
          </ILText>
          <ILText role="bodySm" color={G.meta} style={{ fontSize: 13, marginTop: 1 }}>
            {open ? 'Tap to close' : 'Tap to read while you work'}
          </ILText>
        </View>
        <MaterialIcons name={open ? 'expand-less' : 'expand-more'} size={24} color={G.meta} />
      </Pressable>
      {open ? (
        <View style={{ paddingHorizontal: 16, paddingBottom: 16, borderTopWidth: 1, borderTopColor: DELTA_STITCH_BORDER }}>
          {groups.map((g, i) => (
            <View key={`${g.title}-${i}`} style={{ marginTop: 14 }}>
              {g.title ? (
                <ILText role="label" color={G.dark} style={{ fontFamily: IL_FONTS.display, fontSize: 17, lineHeight: 23 }}>
                  {g.title}
                </ILText>
              ) : null}
              {g.lines.map((l, k) => (
                <View key={`${l.label}-${k}`} style={{ marginTop: 8 }}>
                  {l.label ? (
                    <ILText role="label" color={G.meta} style={{ fontSize: 12 }}>
                      {l.label}
                    </ILText>
                  ) : null}
                  <ILText role="body" color={G.ink} style={{ fontSize: 15, lineHeight: 22, marginTop: 1 }}>
                    {l.text}
                  </ILText>
                </View>
              ))}
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

/**
 * A form in parts. Tabs jump to any part and show which are complete; "Next part" walks through.
 * The task screen's own Submit button sits below.
 */
export function BmStepForm({ draftId, steps, form, setForm, seed, seedNote, onInputFocus }) {
  const [active, setActive] = useState(0);
  const [seeded, setSeeded] = useState(false);
  const tabsRef = useRef(null);
  const tabX = useRef({});
  const { savedAt, touch } = useBmDraft({
    draftId,
    answers: bmAnswers(steps, form),
    seed,
    restore: (answers, source) => {
      setForm((prev) => fillBmBlanks(prev, answers));
      if (source === 'seed') setSeeded(true);
    },
  });

  const many = steps.length > 1;
  const step = steps[active] || steps[0];
  const doneCount = steps.filter((s) => bmStepDone(s, form)).length;
  const last = active >= steps.length - 1;

  const openStep = (i) => {
    setActive(i);
    tabsRef.current?.scrollTo({ x: Math.max(0, (tabX.current[i] || 0) - 40), animated: true });
  };
  const onChange = (id, value) => {
    touch();
    setForm((prev) => writeBmValue(prev, id, value));
  };

  return (
    <View style={{ marginTop: 16 }}>
      {seeded ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 12, backgroundColor: '#E3F1EA', marginBottom: 12 }}>
          <MaterialIcons name="input" size={20} color={DONE_GREEN} />
          <ILText role="bodySm" color={G.ink} style={{ flex: 1, fontSize: 14, lineHeight: 20 }}>
            {seedNote}
          </ILText>
        </View>
      ) : null}

      {many ? (
        <ScrollView
          ref={tabsRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          style={{ marginBottom: 10, flexGrow: 0 }}
          contentContainerStyle={{ flexDirection: 'row', gap: 6, padding: 4, borderRadius: 12, backgroundColor: '#EAE8DC', borderWidth: 1, borderColor: DELTA_STITCH_BORDER }}
        >
          {steps.map((s, i) => {
            const selected = active === i;
            const complete = bmStepDone(s, form);
            return (
              <Pressable
                key={s.key}
                onPress={() => openStep(i)}
                onLayout={(e) => {
                  tabX.current[i] = e.nativeEvent.layout.x;
                }}
                accessibilityRole="tab"
                accessibilityLabel={complete ? `${s.tab}, complete` : s.tab}
                accessibilityState={{ selected }}
                style={{ minHeight: 44, paddingHorizontal: 14, borderRadius: 10, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 5, backgroundColor: selected ? G.dark : G.white, borderWidth: 1, borderColor: selected ? G.dark : DELTA_STITCH_BORDER }}
              >
                {complete ? <MaterialIcons name="check-circle" size={15} color={selected ? '#FFFFFF' : DONE_GREEN} /> : null}
                <ILText role="label" color={selected ? '#FFFFFF' : G.dark} style={{ fontSize: 13, lineHeight: 18 }}>
                  {s.tab}
                </ILText>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      <View style={card}>
        {many ? (
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginBottom: 4 }}>
            <ILText role="eyebrow" color={G.cta} style={[af, { fontSize: 11 }]}>
              Part {active + 1} of {steps.length}
            </ILText>
            <ILText role="label" color={G.meta} style={{ fontSize: 12 }}>
              {doneCount} of {steps.length} complete
            </ILText>
          </View>
        ) : null}
        {/* One box that says the same as the heading: show the words once, above the box. */}
        {step.fields.length > 1 || step.title !== step.fields[0]?.label ? (
          <ILText role="title" color={G.dark} style={{ fontFamily: IL_FONTS.display, fontSize: 20, lineHeight: 26 }}>
            {step.title}
          </ILText>
        ) : null}
        {step.fields.map((f, i) => (
          <BoxField
            key={`${step.key}-${f.id}`}
            first={i === 0}
            label={f.label}
            hint={f.hint}
            optional={f.optional}
            value={readBmValue(form, f.id)}
            onChangeText={(v) => onChange(f.id, v)}
            onFocus={onInputFocus}
            minHeight={step.fields.length === 1 ? 140 : 84}
          />
        ))}
      </View>

      {many ? (
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
          {active > 0 ? (
            <OutlineCta label="Back" icon="arrow-back" onPress={() => openStep(active - 1)} style={{ minHeight: 48 }} />
          ) : null}
          {!last ? (
            <OutlineCta
              label={`Next: ${steps[active + 1].tab}`}
              icon="arrow-forward"
              onPress={() => openStep(active + 1)}
              style={{ flex: 1, minHeight: 48, borderColor: G.dark }}
            />
          ) : null}
        </View>
      ) : null}
      <DraftNote savedAt={savedAt} />
    </View>
  );
}

/** Her notes as teleprompter parts: one block per prompt she has answered. */
function notesToParts(prompts, notes) {
  return prompts
    .filter((p) => String(notes[p.key] || '').trim())
    .map((p) => ({ title: p.label, lines: String(notes[p.key]).trim().split(/\n+/) }));
}

/**
 * A video task: plan it in a few lines, practise with those lines scrolling, then record with
 * them over the camera. Notes stay on this phone and are never required.
 */
export function BmVideoTask({ draftId, task, guide, seed, onInputFocus, onRecord, onUpload, onRecorded }) {
  const prompts = guide.notes || [];
  const [notes, setNotes] = useState({});
  const [seeded, setSeeded] = useState(false);
  const { savedAt, touch } = useBmDraft({
    draftId: `${draftId}:notes`,
    answers: notes,
    seed,
    restore: (answers, source) => {
      setNotes((prev) => fillBmBlanks(prev, answers));
      if (source === 'seed') setSeeded(true);
    },
  });
  const parts = useMemo(() => notesToParts(prompts, notes), [prompts, notes]);

  return (
    <View>
      {prompts.length ? (
        <View style={[card, { marginTop: 12 }]}>
          <ILText role="title" color={G.dark} style={{ fontFamily: IL_FONTS.display, fontSize: 20, lineHeight: 26 }}>
            Your speaking notes
          </ILText>
          <ILText role="bodySm" color={G.meta} style={{ fontSize: 14, lineHeight: 20, marginTop: 4 }}>
            {seeded
              ? 'These start from the pitch you wrote. Shorten them to how you speak.'
              : 'A line or two for each is enough. Only you see these.'}
          </ILText>
          {prompts.map((p, i) => (
            <BoxField
              key={p.key}
              first={i === 0}
              label={p.label}
              hint={p.hint}
              value={notes[p.key] || ''}
              onChangeText={(v) => {
                touch();
                setNotes((prev) => ({ ...prev, [p.key]: v }));
              }}
              onFocus={onInputFocus}
              minHeight={64}
            />
          ))}
          <DraftNote savedAt={savedAt} />
        </View>
      ) : null}
      {parts.length ? (
        <View style={{ marginTop: 4 }}>
          <BrandVideoTeleprompter
            parts={parts}
            title="Practise with your notes"
            help="Read them aloud once or twice. Then record below, or upload a video you have already made."
          />
        </View>
      ) : null}
      <BrandVideoRecordPanel
        kicker={[task.kind, task.week].filter(Boolean).join(' · ')}
        title={guide.title}
        stageNote="Front camera · up to 5 min"
        hint={
          onRecord
            ? parts.length
              ? 'Your notes show on screen while you record.'
              : 'One take is enough. It does not have to be perfect.'
            : 'Choose a video from this device.'
        }
        onRecord={onRecord}
        onUpload={onUpload}
        scriptParts={parts}
        onRecorded={onRecorded}
      />
    </View>
  );
}

/** Paste a link, checked as she types. */
export function BmLinkField({ label, value, onChangeText, links, onFocus }) {
  const typed = String(value || '').trim();
  const right = links.pattern.test(typed);
  return (
    <View style={[card, { marginTop: 12 }]}>
      <ILText role="label" color={G.dark} style={{ fontSize: 14, fontFamily: IL_FONTS.semibold }}>
        {label || 'Your link'}
      </ILText>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        onFocus={onFocus}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        placeholder={links.example}
        placeholderTextColor="#64748B"
        accessibilityLabel={label || 'Your link'}
        style={[inputStyle, { marginTop: 8, minHeight: 48 }]}
      />
      {typed ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 }}>
          <MaterialIcons name={right ? 'check-circle' : 'error-outline'} size={16} color={right ? DONE_GREEN : G.cta} />
          <ILText role="bodySm" color={right ? DONE_GREEN : G.cta} style={{ flex: 1, fontSize: 13, lineHeight: 18 }}>
            {right ? 'This is a LinkedIn link' : 'Paste the link from LinkedIn. It has linkedin.com in it.'}
          </ILText>
        </View>
      ) : null}
      <OutlineCta
        label="Open LinkedIn"
        icon="open-in-new"
        onPress={() => openLink('https://www.linkedin.com/')}
        style={{ marginTop: 12, minHeight: 48 }}
      />
    </View>
  );
}
