/**
 * App usage — how long people stay, which pages they open, what they tap, and where guests stop
 * before paying. Numbers come from the cmsAppUsage function (services/appUsage.js counts them in
 * the app). First names only.
 */
import React, { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { httpsCallable } from 'firebase/functions';
import { functions } from '../../services/firebase';
import { usageScreenLabel, usageTapLabel, usageTime } from '../../constants/usageNames';
import { A, Btn, Card, H, Notice, Row, T } from './adminUi';
import { Segmented } from './batchHub/cmsBits';

const PEOPLE = [
  { value: 'all', label: 'Everyone' },
  { value: 'guest', label: 'Guests' },
  { value: 'lep', label: 'LEP' },
  { value: '100bm', label: '100BM' },
  { value: 'mbw', label: 'MBW' },
];
const GROUP = { guest: 'Guests', lep: 'LEP', '100bm': '100BM', mbw: 'MBW', other: 'Other learners' };
const DAYS = [
  { value: 7, label: '7 days' },
  { value: 14, label: '14 days' },
  { value: 30, label: '30 days' },
];
const STEPS = [
  ['open', 'Opened the app'],
  ['program', 'Looked at a program'],
  ['book', 'Tapped Book'],
  ['paid', 'Paid'],
];

const day = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
const each = (seconds, people) => (people ? usageTime(seconds / people) : '–');

function Title({ children, note }) {
  return (
    <View style={{ marginBottom: 10 }}>
      <T size={15} weight="semibold">{children}</T>
      {note ? <T size={12} color={A.muted}>{note}</T> : null}
    </View>
  );
}

/** A name, its number, and a bar to compare it with the longest one. */
function Bar({ label, value, part }) {
  return (
    <View style={{ marginBottom: 10 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <T size={13} style={{ flex: 1, paddingRight: 12 }}>{label}</T>
        <T size={13} weight="semibold">{value}</T>
      </View>
      <View style={{ height: 6, borderRadius: 3, backgroundColor: '#F1EEE6', marginTop: 4, overflow: 'hidden' }}>
        <View style={{ width: `${Math.max(1, Math.round(part * 100))}%`, height: 6, borderRadius: 3, backgroundColor: A.navy }} />
      </View>
    </View>
  );
}

function Trend({ rows }) {
  const most = Math.max(1, ...rows.map((r) => r.people));
  return (
    <Card style={{ padding: 16, marginBottom: 12 }}>
      <Title>People using the app each day</Title>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
        {rows.map((r, i) => (
          <View key={r.day} style={{ flex: 1, alignItems: 'center', marginHorizontal: 2 }}>
            <T size={11}>{r.people || ''}</T>
            <View style={{ width: '100%', maxWidth: 44, height: Math.max(2, (r.people / most) * 90), borderRadius: 4, backgroundColor: r.people ? A.navy : A.line }} />
            <T size={10} color={A.muted} style={{ marginTop: 4 }}>{rows.length <= 14 || i % 5 === 0 ? day(r.day) : ' '}</T>
          </View>
        ))}
      </View>
    </Card>
  );
}

export default function UsageAdmin() {
  const [segment, setSegment] = useState('all');
  const [days, setDays] = useState(7);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [again, setAgain] = useState(0);

  useEffect(() => {
    let alive = true;
    setError(null);
    setData(null);
    httpsCallable(functions, 'cmsAppUsage')({ segment, days })
      .then((r) => alive && setData(r.data))
      .catch((e) => alive && setError(e?.message || 'Could not load app usage.'));
    return () => {
      alive = false;
    };
  }, [segment, days, again]);

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 24 }}>
      <H style={{ marginBottom: 4 }}>App usage</H>
      <T color={A.muted} style={{ marginBottom: 14, maxWidth: 780 }}>
        How long people stay, which pages they open and what they tap. Counting starts when a phone gets the update
        that added it. Staff accounts are not counted. One guest’s own activity is in App guests.
      </T>
      <Card style={{ padding: 12, marginBottom: 12 }}>
        <Row gap={12} style={{ alignItems: 'center' }}>
          <Segmented options={PEOPLE} value={segment} onChange={setSegment} />
          <Segmented options={DAYS} value={days} onChange={setDays} />
          <Btn label="Refresh" kind="ghost" small onPress={() => setAgain((n) => n + 1)} />
        </Row>
      </Card>
      {error ? <Notice tone="error">{error}</Notice> : null}
      {!data && !error ? <T color={A.muted}>Loading…</T> : null}
      {data ? <Body data={data} /> : null}
    </ScrollView>
  );
}

function Body({ data }) {
  const { totals, groups, trend, screens, taps, funnel, people, segment } = data;
  if (!totals.personDays) return <Notice>Nothing counted yet for these people and days.</Notice>;
  const longest = Math.max(1, ...screens.map((s) => s.sec));
  const mostTaps = Math.max(1, ...taps.map((t) => t.count));
  return (
    <>
      <Row gap={10} style={{ marginBottom: 12 }}>
        {[
          [each(totals.seconds, totals.personDays), 'Time per person, per day', 'on the days she opens the app'],
          [each(totals.seconds, totals.visits), 'Time per visit', 'each time she opens it'],
          [Math.round((totals.personDays / data.days) * 10) / 10, 'People per day', 'on average'],
          [totals.visits, 'Visits', `in ${data.days} days`],
        ].map(([n, label, hint]) => (
          <Card key={label} style={{ flex: 1, minWidth: 170, padding: 14 }}>
            <T size={24} weight="bold">{n}</T>
            <T size={13} weight="semibold">{label}</T>
            <T size={12} color={A.muted}>{hint}</T>
          </Card>
        ))}
      </Row>

      <Trend rows={trend} />

      {segment === 'all' ? (
        <Card style={{ padding: 16, marginBottom: 12 }}>
          <Title note="Average for one person on a day she opens the app">Time per day, by group</Title>
          {Object.entries(groups)
            .filter(([, g]) => g.personDays)
            .map(([k, g]) => (
              <Row key={k} style={{ paddingVertical: 6, borderTopWidth: 1, borderTopColor: A.line }}>
                <T size={13} style={{ flex: 1 }}>{GROUP[k]}</T>
                <T size={13} weight="semibold">{each(g.seconds, g.personDays)}</T>
              </Row>
            ))}
        </Card>
      ) : null}

      {(segment === 'all' || segment === 'guest') && funnel.open ? (
        <Card style={{ padding: 16, marginBottom: 12 }}>
          <Title note={`Guests first counted in these ${data.days} days. Test payments are left out.`}>Guests: path to payment</Title>
          {STEPS.map(([k, label], i) => {
            const before = i ? funnel[STEPS[i - 1][0]] : 0;
            return (
              <View key={k}>
                <Bar label={label} value={`${funnel[k]} (${Math.round((funnel[k] / funnel.open) * 100)}%)`} part={funnel[k] / funnel.open} />
                {i && before > funnel[k] ? <T size={12} color={A.danger} style={{ marginTop: -4, marginBottom: 10 }}>{before - funnel[k]} stopped before this</T> : null}
              </View>
            );
          })}
        </Card>
      ) : null}

      <Row gap={12} style={{ alignItems: 'flex-start', marginBottom: 12 }}>
        <Card style={{ flex: 1, minWidth: 320, padding: 16 }}>
          <Title note="Total time, and the average for each time it was opened">Pages</Title>
          {screens.map((s) => (
            <Bar key={s.name} label={`${usageScreenLabel(s.name)} · opened ${s.views}×, ${each(s.sec, s.views)} each`} value={usageTime(s.sec)} part={s.sec / longest} />
          ))}
        </Card>
        <Card style={{ flex: 1, minWidth: 320, padding: 16 }}>
          <Title note="Main buttons only">Taps</Title>
          {taps.length ? null : <T color={A.muted}>No taps yet.</T>}
          {taps.map((t) => (
            <Bar key={t.name} label={usageTapLabel(t.name)} value={t.count} part={t.count / mostTaps} />
          ))}
        </Card>
      </Row>

      {people.length ? (
        <Card style={{ padding: 16 }}>
          <Title note="Learners with the most time in these days">Time per learner</Title>
          {people.map((p, i) => (
            <Row key={i} style={{ paddingVertical: 7, borderTopWidth: 1, borderTopColor: A.line }}>
              <T size={13} weight="semibold" style={{ flex: 1, minWidth: 110 }}>{p.name}</T>
              <T size={13} color={A.muted} style={{ width: 110 }}>{GROUP[p.segment] || ''}</T>
              <T size={13} style={{ width: 130 }}>{each(p.seconds, p.days)} a day</T>
              <T size={13} style={{ width: 130 }}>{usageTime(p.seconds)} in all</T>
              <T size={13} color={A.muted} style={{ width: 120 }}>{p.days} {p.days === 1 ? 'day' : 'days'}, last {day(p.lastDay)}</T>
            </Row>
          ))}
        </Card>
      ) : null}
    </>
  );
}
