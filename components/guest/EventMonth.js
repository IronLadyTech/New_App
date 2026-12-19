import React, { useState } from 'react';
import { Linking, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G } from '../../constants/guestTheme';
import { guestEventName, useGuestEvents } from '../../hooks/useGuestEvents';
import { addToCalendar, openAddedEvent, useCalendarAdded } from '../../utils/calendarAdd';
import { armyEventCalendarUrl } from '../../utils/armyEventCalendar';

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const MON = MONTHS.map((m) => m.slice(0, 3));
const FIRST = 6; // upcoming events shown before "Show more"
const PAST = 6;

const pad = (n) => String(n).padStart(2, '0');
/** 0 is Monday. */
const weekday = (y, m, d) => (new Date(Date.UTC(y, m, d)).getUTCDay() + 6) % 7;

function placeLabel(ev) {
  if (ev.mode !== 'offline') return 'Online';
  return ev.city ? `In person · ${ev.city}` : 'In person · venue to be announced';
}

function dayLine(ev) {
  const y = Number(ev.dateIso.slice(0, 4));
  const m = Number(ev.dateIso.slice(5, 7)) - 1;
  const d = Number(ev.dateIso.slice(8, 10));
  return `${DAYS[weekday(y, m, d)]}, ${d} ${MONTHS[m]}`;
}

/**
 * Engage → Events for guests: the upcoming events themselves first (what, when, where, add to
 * calendar, register), then the ones that have happened. Read from the event sheet the team
 * edits; members-only events are left out (see useGuestEvents).
 */
export default function EventList({ style, past: pastTop }) {
  const { upcoming, past, loading } = useGuestEvents();
  const [all, setAll] = useState(false);
  const shown = all ? upcoming : upcoming.slice(0, FIRST);
  return (
    <View style={style}>
      <Head>Upcoming events</Head>
      {shown.length ? (
        shown.map((ev) => <EventCard key={ev.id || `${ev.dateIso}${ev.title}`} ev={ev} />)
      ) : (
        <View style={{ marginTop: 12, borderRadius: 24, backgroundColor: '#FFFDF7', padding: 20 }}>
          <ILText role="title" color={G.ink} style={{ fontFamily: IL_FONTS.displayBold, fontSize: 20, lineHeight: 27 }}>
            {loading ? 'Getting the dates' : 'New dates coming soon'}
          </ILText>
          <ILText role="body" color={G.body} style={{ marginTop: 6, fontSize: 16, lineHeight: 22 }}>
            {loading ? 'One moment.' : 'Check back in a few days.'}
          </ILText>
        </View>
      )}
      {upcoming.length > FIRST ? (
        <Pressable
          onPress={() => setAll((v) => !v)}
          accessibilityRole="button"
          accessibilityState={{ expanded: all }}
          style={{ marginTop: 14, minHeight: 52, borderRadius: 26, borderWidth: 1.5, borderColor: G.ink, alignItems: 'center', justifyContent: 'center' }}
        >
          <ILText role="label" color={G.ink} style={{ fontSize: 16, lineHeight: 20 }}>
            {all ? 'Show fewer events' : `Show all ${upcoming.length} events`}
          </ILText>
        </Pressable>
      ) : null}

      {pastTop || past.length ? (
        <>
          <Head style={{ marginTop: 34 }}>Past events</Head>
          {pastTop}
          {past.slice(0, PAST).map((ev) => (
            <PastRow key={ev.id || `${ev.dateIso}${ev.title}`} ev={ev} />
          ))}
        </>
      ) : null}
    </View>
  );
}

function Head({ children, style }) {
  return (
    <ILText
      role="title"
      color={G.ink}
      accessibilityRole="header"
      style={[{ fontFamily: IL_FONTS.displayBold, fontSize: 22, lineHeight: 29, letterSpacing: -0.3 }, style]}
    >
      {children}
    </ILText>
  );
}

export function Month({ iso, events, picked, onDay, onBack, onNext }) {
  const y = Number(iso.slice(0, 4));
  const m = Number(iso.slice(5, 7)) - 1;
  const lead = weekday(y, m, 1);
  const total = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const cells = [...Array(lead).fill(null), ...Array.from({ length: total }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  return (
    <>
      <View style={{ backgroundColor: '#C8161D', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, paddingVertical: 6 }}>
        <Turn name="chevron-left" label="Previous month" onPress={onBack} />
        <ILText role="title" color="#FFFFFF" align="center" style={{ flex: 1, fontFamily: IL_FONTS.displayBold, fontSize: 22, lineHeight: 32 }}>
          {MONTHS[m]} {y}
        </ILText>
        <Turn name="chevron-right" label="Next month" onPress={onNext} />
      </View>
      <View style={{ flexDirection: 'row', paddingHorizontal: 8, paddingTop: 12 }}>
        {DAYS.map((d) => (
          <ILText key={d} role="label" color={G.body} align="center" maxFontSizeMultiplier={1} style={{ flex: 1, fontSize: 14, lineHeight: 18 }}>
            {d.slice(0, 3)}
          </ILText>
        ))}
      </View>
      {/* A row per week: wrapping cells of a seventh each put only six on a line on some phones. */}
      <View style={{ paddingHorizontal: 8, paddingBottom: 12, paddingTop: 4 }}>
        {Array.from({ length: cells.length / 7 }, (_, w) => (
          <View key={w} style={{ flexDirection: 'row' }}>
            {cells.slice(w * 7, w * 7 + 7).map((d, i) => {
              const date = d ? `${iso}-${pad(d)}` : null;
              const n = d ? events.filter((ev) => ev.dateIso === date).length : 0;
              const on = n > 0 && date === picked;
              const disc = {
                width: 38,
                height: 38,
                borderRadius: 19,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: on ? '#C8161D' : n ? G.pink : 'transparent',
              };
              const text = (
                <View style={disc}>
                  <ILText role="label" color={on ? '#FFFFFF' : n ? '#A90F15' : G.meta} maxFontSizeMultiplier={1} style={{ fontSize: 16, lineHeight: 21, fontFamily: n ? IL_FONTS.bold : undefined }}>
                    {d || ''}
                  </ILText>
                </View>
              );
              const box = { flex: 1, height: 46, alignItems: 'center', justifyContent: 'center' };
              return n ? (
                <Pressable
                  key={i}
                  onPress={() => onDay(date)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={`${d} ${MONTHS[m]}, ${n === 1 ? 'one event' : `${n} events`}`}
                  style={box}
                >
                  {text}
                </Pressable>
              ) : (
                <View key={i} style={box}>
                  {text}
                </View>
              );
            })}
          </View>
        ))}
      </View>
    </>
  );
}

function Turn({ name, label, onPress }) {
  return (
    <Pressable
      onPress={onPress || undefined}
      disabled={!onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !onPress }}
      style={{ width: 46, height: 46, alignItems: 'center', justifyContent: 'center', opacity: onPress ? 1 : 0.3 }}
    >
      <MaterialIcons name={name} size={28} color="#FFFFFF" />
    </Pressable>
  );
}

function EventCard({ ev }) {
  const name = guestEventName(ev);
  const offline = ev.mode === 'offline';
  const url = armyEventCalendarUrl({ ...ev, title: name });
  const added = useCalendarAdded(url);
  return (
    <View style={{ marginTop: 12, borderRadius: 24, backgroundColor: offline ? '#8E0D13' : G.teal, padding: 20 }}>
      <ILText role="title" color="#FFFFFF" style={{ fontFamily: IL_FONTS.displayBold, fontSize: 22, lineHeight: 29 }}>
        {name}
      </ILText>
      <ILText role="body" color="#FFFFFF" style={{ marginTop: 6, fontSize: 16, lineHeight: 22 }}>
        {dayLine(ev)}
        {ev.timeLabel && !ev.timeGuessed ? ` · ${ev.timeLabel}` : ''}
      </ILText>
      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', marginTop: 8 }}>
        <MaterialIcons name={offline ? 'place' : 'videocam'} size={18} color={G.pink} />
        <ILText role="label" color={G.pink} style={{ marginLeft: 6, fontSize: 14, lineHeight: 19 }}>
          {placeLabel(ev)}
          {ev.rerun ? ' · Replay' : ''}
        </ILText>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 10 }}>
        {url ? (
          <Pill
            icon={added ? 'check-circle' : 'event'}
            iconColor={added ? '#1B7A4A' : G.ink}
            label={added ? 'In your calendar' : 'Add to my calendar'}
            a11y={added ? `${name} is in your calendar. Open it` : `Add ${name} to my calendar`}
            onPress={() => (added ? openAddedEvent(url) : addToCalendar(url))}
          />
        ) : null}
        {ev.registerUrl ? (
          <Pill
            icon="how-to-reg"
            label="Register"
            a11y={`Register for ${name}`}
            onPress={() => Linking.openURL(ev.registerUrl).catch(() => {})}
            solid
          />
        ) : null}
      </View>
    </View>
  );
}

function Pill({ icon, iconColor, label, a11y, onPress, solid }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      style={{
        marginTop: 8,
        marginRight: 8,
        minHeight: 48,
        paddingHorizontal: 18,
        borderRadius: 24,
        backgroundColor: solid ? '#D3151C' : '#FFFFFF',
        flexDirection: 'row',
        alignItems: 'center',
      }}
    >
      <MaterialIcons name={icon} size={18} color={solid ? '#FFFFFF' : iconColor || G.ink} />
      <ILText role="label" color={solid ? '#FFFFFF' : G.ink} style={{ marginLeft: 8, fontSize: 16, lineHeight: 20 }}>
        {label}
      </ILText>
    </Pressable>
  );
}

/** A past event: a date leaf and what it was. */
function PastRow({ ev }) {
  const d = Number(ev.dateIso.slice(8, 10));
  const m = Number(ev.dateIso.slice(5, 7)) - 1;
  return (
    <View style={{ marginTop: 10, flexDirection: 'row', alignItems: 'center', borderRadius: 20, backgroundColor: '#FFFDF7', padding: 12 }}>
      <View style={{ width: 54, borderRadius: 12, overflow: 'hidden', backgroundColor: G.pink, alignItems: 'center' }}>
        <View style={{ alignSelf: 'stretch', backgroundColor: '#8E0D13', paddingVertical: 2 }}>
          <ILText role="label" color="#FFFFFF" align="center" maxFontSizeMultiplier={1} style={{ fontSize: 12, lineHeight: 16 }}>
            {MON[m]}
          </ILText>
        </View>
        <ILText role="title" color={G.ink} align="center" maxFontSizeMultiplier={1} style={{ fontFamily: IL_FONTS.displayBold, fontSize: 22, lineHeight: 30 }}>
          {d}
        </ILText>
      </View>
      <View style={{ flex: 1, marginLeft: 14 }}>
        <ILText role="label" color={G.ink} style={{ fontSize: 16, lineHeight: 21 }}>
          {guestEventName(ev)}
        </ILText>
        <ILText role="bodySm" color={G.body} style={{ marginTop: 2, fontSize: 14, lineHeight: 19 }}>
          {placeLabel(ev).replace(' · venue to be announced', '')}
        </ILText>
      </View>
    </View>
  );
}
