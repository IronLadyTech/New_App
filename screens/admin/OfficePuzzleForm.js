import React, { useMemo } from 'react';
import { View } from 'react-native';
import PuzzleArt, { PUZZLE_ART } from '../../components/lep/PuzzleArt';
import { PuzzleCard } from '../../components/lep/PuzzleOfDay';
import { PUZZLE_TOPICS } from '../../constants/leadershipPuzzles';
import { PUZZLE_LETTERS, puzzleError, puzzleFromRow } from '../../utils/officePuzzles';
import { A, Card, Field, Input, Row, Select, T } from './adminUi';

const TOPICS = PUZZLE_TOPICS.map((t) => ({ value: t, label: t }));
const TYPES = [
  { value: 'pick', label: 'Pick the best answer' },
  { value: 'order', label: 'Put three steps in order' },
];
const ANSWERS = PUZZLE_LETTERS.map((k) => ({ value: k, label: `Answer ${k}` }));
const PLACE = { A: 'First', B: 'Second', C: 'Third' };

/** CMS → Guest app → Office puzzles: one office situation for the LEP Learn page. */
export function OfficePuzzleForm({ draft, set }) {
  const order = draft.type === 'order';
  return (
    <>
      <T size={12} color={A.muted} style={{ marginBottom: 10, lineHeight: 17 }}>
        LEP members get one puzzle a day, in this list's order, then it starts again. Keep them about work: office politics, leadership, teams and corporate life.
      </T>
      <Field label="Situation and question">
        <Input value={draft.title} onChangeText={(v) => set({ title: v })} multiline rows={3} placeholder="A colleague presents your idea as his own. What do you do?" />
      </Field>
      <Row gap={12} style={{ flexWrap: 'wrap' }}>
        <Field label="Topic" style={{ flex: 1, minWidth: 160 }}>
          <Select value={draft.topic} onChange={(v) => set({ topic: v })} options={TOPICS} />
        </Field>
        <Field label="Kind of puzzle" style={{ flex: 1, minWidth: 190 }}>
          <Select value={draft.type} onChange={(v) => set({ type: v })} options={TYPES} />
        </Field>
      </Row>
      <Field label="Picture">
        <Row gap={12} style={{ alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <Select value={draft.art} onChange={(v) => set({ art: v })} options={PUZZLE_ART} />
          </View>
          <View style={{ backgroundColor: '#113744', borderRadius: 10, padding: 6 }}>
            <PuzzleArt name={draft.art} size={48} />
          </View>
        </Row>
      </Field>
      {order ? (
        <>
          {PUZZLE_LETTERS.map((k) => (
            <Field key={k} label={`${PLACE[k]} step`} hint={k === 'A' ? 'Write them in the right order. The app mixes them up.' : undefined}>
              <Input value={draft[`option${k}`]} onChangeText={(v) => set({ [`option${k}`]: v })} />
            </Field>
          ))}
          <Field label="When the order is wrong (optional)">
            <Input value={draft.oops} onChangeText={(v) => set({ oops: v })} placeholder="She is already looking at her phone. Try another order." />
          </Field>
        </>
      ) : (
        <>
          <Field label="Best answer">
            <Select value={draft.answer} onChange={(v) => set({ answer: v })} options={ANSWERS} />
          </Field>
          {PUZZLE_LETTERS.map((k) => (
            <View key={k} style={{ borderTopWidth: 1, borderTopColor: A.line, paddingTop: 12, marginTop: 4 }}>
              <Field label={`Answer ${k}${k === draft.answer ? ' (best)' : k === 'C' ? ' (optional)' : ''}`}>
                <Input value={draft[`option${k}`]} onChangeText={(v) => set({ [`option${k}`]: v })} />
              </Field>
              {k === draft.answer ? null : (
                <Field label="Why it does not work" hint="She sees this when she picks it, then tries again">
                  <Input value={draft[`why${k}`]} onChangeText={(v) => set({ [`why${k}`]: v })} />
                </Field>
              )}
            </View>
          ))}
        </>
      )}
      <Field label="What she learns" hint="Shown with the right answer, two or three short sentences">
        <Input value={draft.body} onChangeText={(v) => set({ body: v })} multiline rows={3} />
      </Field>
      <Field label="Try it today" hint="One small thing she can do at work today">
        <Input value={draft.today} onChangeText={(v) => set({ today: v })} multiline rows={2} />
      </Field>
      <Field label="Book the idea comes from (optional)">
        <Input value={draft.book} onChangeText={(v) => set({ book: v })} placeholder="Radical Candor, Kim Scott" />
      </Field>
    </>
  );
}

/** The real card from the app with what is in the form now; she can try the answers. */
export function OfficePuzzlePreview({ draft }) {
  const list = useMemo(() => {
    const p = puzzleFromRow({ id: 'draft', ...draft });
    return p ? [p] : null;
  }, [draft]);
  return (
    <View style={{ width: 360 }}>
      <T size={13} weight="bold" style={{ marginBottom: 8 }}>In the app: LEP, Learn</T>
      {list ? (
        <PuzzleCard key={JSON.stringify(list)} list={list} preview />
      ) : (
        <Card style={{ padding: 16 }}>
          <T size={13} color={A.muted} style={{ lineHeight: 19 }}>
            {`The card shows here when the form is complete. Next: ${puzzleError(draft)}`}
          </T>
        </Card>
      )}
    </View>
  );
}
