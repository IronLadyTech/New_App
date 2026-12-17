/**
 * App guests — people who signed in with a number that has no program seat.
 * For CX and sales follow-up: who they are, how active, how far in the free
 * challenge, Masterclass or not, and numbers that need a CX check in Zoho.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { Linking, Platform, ScrollView, View } from 'react-native';
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { A, Btn, Card, H, Input, Notice, Row, T } from './adminUi';
import { Pill, Segmented } from './batchHub/cmsBits';
import { usageScreenLabel, usageTapLabel, usageTime } from '../../constants/usageNames';

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'mc', label: 'Masterclass' },
  { value: 'explore', label: 'Explore' },
  { value: 'profile', label: 'Filled profile' },
  { value: 'almost', label: 'Tapped Book, not paid' },
  { value: 'cx', label: 'Needs CX check' },
  { value: 'quiet', label: 'Not seen 3+ days' },
  { value: 'new', label: 'New this week' },
];

/** What she wrote on her profile page in the app. */
const PROFILE = [
  ['goal', 'Big goal'],
  ['next', 'Wants next'],
  ['work', 'Work'],
  ['experience', 'Experience'],
  ['city', 'City'],
];
const answers = (g) => PROFILE.filter(([k]) => g.profile?.[k]);

/** She tapped a Book button and has not paid for anything in the app: the first ones to call. */
const almost = (g) => Boolean(g.usage?.steps?.book) && !Object.values(g.registrations || {}).some((r) => r?.paymentId);

/** "Program page: LEP 5 min · Guest Home 2 min" */
const top = (map, text, size) =>
  Object.entries(map || {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, size)
    .map(([k, v]) => text(k, v))
    .join(' · ');

/** Guests type these: text that starts like a formula must stay text when the file opens in Excel. */
const cell = (v) => {
  const s = String(v);
  return `"${(/^[=+\-@\t\r]/.test(s) && !/^\+\d+$/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
};

function ms(v) {
  if (!v) return 0;
  if (typeof v.toMillis === 'function') return v.toMillis();
  if (typeof v.seconds === 'number') return v.seconds * 1000;
  return Date.parse(v) || 0;
}

function ago(v) {
  const t = ms(v);
  if (!t) return '—';
  const days = Math.floor((Date.now() - t) / 86400000);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  return `${days} days ago`;
}

function open(url) {
  if (Platform.OS === 'web') window.open(url, '_blank', 'noopener');
  else Linking.openURL(url).catch(() => {});
}

export default function GuestsAdmin() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');

  useEffect(
    () =>
      onSnapshot(
        query(collection(db, 'app_guests'), orderBy('lastSeenAt', 'desc'), limit(1000)),
        (snap) => setRows(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
        (e) => setError(e?.message || 'Could not load guests.')
      ),
    []
  );

  const counts = useMemo(() => {
    const list = rows || [];
    const week = Date.now() - 7 * 86400000;
    return {
      all: list.length,
      mc: list.filter((g) => g.tier === 'mc').length,
      profile: list.filter((g) => answers(g).length).length,
      cx: list.filter((g) => g.needsCx).length,
      newWeek: list.filter((g) => ms(g.firstSeenAt) > week).length,
      challengeDone: list.filter((g) => g.challengeDoneAt).length,
      leadsCreated: list.filter((g) => g.leadCreatedByApp).length,
    };
  }, [rows]);

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    const quiet = Date.now() - 3 * 86400000;
    const week = Date.now() - 7 * 86400000;
    return (rows || []).filter((g) => {
      if (filter === 'mc' && g.tier !== 'mc') return false;
      if (filter === 'explore' && g.tier === 'mc') return false;
      if (filter === 'profile' && !answers(g).length) return false;
      if (filter === 'almost' && !almost(g)) return false;
      if (filter === 'cx' && !g.needsCx) return false;
      if (filter === 'quiet' && ms(g.lastSeenAt) > quiet) return false;
      if (filter === 'new' && ms(g.firstSeenAt) < week) return false;
      if (term && !`${g.name || ''} ${g.zohoLeadName || ''} ${g.phone || ''} ${answers(g).map(([k]) => g.profile[k]).join(' ')}`.toLowerCase().includes(term)) return false;
      return true;
    });
  }, [rows, filter, q]);

  const exportCsv = () => {
    if (Platform.OS !== 'web') return;
    const head = ['Name', 'Phone', 'Type', 'Lead status', 'First seen', 'Last seen', 'Visits', 'Challenge day', 'Challenge done', 'Needs CX check', ...PROFILE.map(([, label]) => label), 'Minutes in app', 'Tapped Book, not paid'];
    const lines = shown.map((g) =>
      [g.name || '', g.phone, g.tier === 'mc' ? 'Masterclass' : 'Explore', g.leadStatus || '', new Date(ms(g.firstSeenAt)).toISOString().slice(0, 10), new Date(ms(g.lastSeenAt)).toISOString().slice(0, 10), g.visits || 0, g.challengeDay || 0, g.challengeDoneAt ? 'Yes' : '', g.needsCx || '', ...PROFILE.map(([k]) => g.profile?.[k] || ''), Math.round((g.usage?.seconds || 0) / 60), almost(g) ? 'Yes' : '']
        .map(cell)
        .join(',')
    );
    const blob = new Blob(['\ufeff' + [head.join(','), ...lines].join('\n')], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `app-guests-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 24 }}>
      <H style={{ marginBottom: 4 }}>App guests</H>
      <T color={A.muted} style={{ marginBottom: 14, maxWidth: 780 }}>
        People who signed in with a number that has no program seat. Masterclass guests (MC Enrolled / MC Completed)
        also see their recordings. New numbers are added to Zoho as a Lead (Lead Source “App”). Guests get a
        daily evening reminder in the app until they finish the 4-day challenge.
      </T>

      {error ? <Notice tone="error">{error}</Notice> : null}

      <Row gap={10} style={{ flexWrap: 'wrap', marginBottom: 12 }}>
        {[
          [counts.all, 'Guests'],
          [counts.newWeek, 'New this week'],
          [counts.mc, 'Masterclass'],
          [counts.challengeDone, 'Finished the challenge'],
          [counts.profile, 'Filled profile'],
          [counts.leadsCreated, 'New Zoho Leads'],
          [counts.cx, 'Need a CX check'],
        ].map(([n, label]) => (
          <Card key={label} style={{ flex: 1, minWidth: 140, padding: 12 }}>
            <T size={22} weight="bold">{rows ? n : '–'}</T>
            <T size={12} color={A.muted}>{label}</T>
          </Card>
        ))}
      </Row>

      <Card style={{ padding: 12, marginBottom: 12 }}>
        <Row gap={12} style={{ flexWrap: 'wrap', alignItems: 'center' }}>
          <Segmented options={FILTERS} value={filter} onChange={setFilter} />
          <View style={{ flex: 1, minWidth: 200 }}>
            <Input value={q} onChangeText={setQ} placeholder="Search name, phone, city, work or goal" />
          </View>
          <Btn label="Download CSV" kind="ghost" small onPress={exportCsv} />
        </Row>
      </Card>

      {rows === null ? <T color={A.muted}>Loading guests…</T> : null}
      {rows && !shown.length ? <T color={A.muted}>No guests match.</T> : null}
      {shown.map((g) => {
        const digits = String(g.phone || '').replace(/\D/g, '');
        const hello = encodeURIComponent(
          `Hi${g.name || g.zohoLeadName ? ` ${String(g.name || g.zohoLeadName).split(' ')[0]}` : ''}, this is the Iron Lady team. Thank you for joining the app! How can we help you take your next step?`
        );
        return (
          <Card key={g.id} style={{ marginBottom: 8, padding: 12 }}>
            <Row gap={10} style={{ alignItems: 'center', flexWrap: 'wrap' }}>
              <View style={{ flex: 1.4, minWidth: 180 }}>
                <T size={14} weight="semibold">{g.name || g.zohoLeadName || 'Name not given yet'}</T>
                <T size={12} color={A.muted}>{g.phone}</T>
              </View>
              <View style={{ flex: 1.6, minWidth: 220 }}>
                <Row gap={0} style={{ flexWrap: 'wrap' }}>
                  <Pill label={g.tier === 'mc' ? 'Masterclass' : 'Explore'} tone={g.tier === 'mc' ? 'warn' : 'neutral'} />
                  <Pill label={g.leadStatus ? `Zoho: ${g.leadStatus}` : g.inZoho ? 'In Zoho' : 'Not in Zoho yet'} tone="muted" />
                  {g.challengeDoneAt ? <Pill label="Challenge done" tone="ok" /> : g.challengeDay ? <Pill label={`Challenge day ${g.challengeDay}`} tone="ok" /> : null}
                  {almost(g) ? <Pill label="Tapped Book, not paid" tone="warn" /> : null}
                </Row>
              </View>
              <View style={{ flex: 1, minWidth: 140 }}>
                <T size={12}>Last seen {ago(g.lastSeenAt)}</T>
                <T size={11} color={A.muted}>Joined {ago(g.firstSeenAt)} · {g.visits || 1} visits</T>
              </View>
              <Row gap={6}>
                {digits ? <Btn label="WhatsApp" kind="ghost" small onPress={() => open(`https://wa.me/${digits}?text=${hello}`)} /> : null}
                {digits ? <Btn label="Call" kind="ghost" small onPress={() => open(`tel:+${digits}`)} /> : null}
              </Row>
            </Row>
            {answers(g).length ? (
              <Row gap={20} style={{ flexWrap: 'wrap', alignItems: 'flex-start', marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: A.line }}>
                {answers(g).map(([k, label]) => (
                  <View key={k} style={k === 'goal' ? { flexBasis: '100%' } : { maxWidth: 320 }}>
                    <T size={11} color={A.muted}>{label}</T>
                    <T size={k === 'goal' ? 14 : 13} weight={k === 'goal' ? 'semibold' : undefined}>{g.profile[k]}</T>
                  </View>
                ))}
              </Row>
            ) : null}
            {g.usage?.seconds ? (
              <View style={{ marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: A.line }}>
                <T size={12}>
                  Time in the app: {usageTime(g.usage.seconds)}. Most time on: {top(g.usage.screens, (k, v) => `${usageScreenLabel(k)} (${usageTime(v)})`, 4)}
                </T>
                {Object.keys(g.usage.taps || {}).length ? (
                  <T size={12} style={{ marginTop: 3 }}>Tapped: {top(g.usage.taps, (k, v) => `${usageTapLabel(k)}${v > 1 ? ` ×${v}` : ''}`, 6)}</T>
                ) : null}
              </View>
            ) : null}
            {g.needsCx ? (
              <T size={12} color={A.danger} style={{ marginTop: 8 }}>⚠ {g.needsCx}</T>
            ) : null}
          </Card>
        );
      })}
    </ScrollView>
  );
}
