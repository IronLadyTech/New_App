import React, { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G } from '../../constants/guestTheme';
import { useArmyEventCalendar } from '../../hooks/useArmyEventCalendar';
import { addToCalendar, openAddedEvent, useCalendarAdded } from '../../utils/calendarAdd';
import { armyEventCalendarUrl, armyEventCityMatches } from '../../utils/armyEventCalendar';

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const PLACES = ['All India', 'Online', 'Bengaluru', 'Mumbai', 'Pune', 'Hyderabad'];

const pad = (n) => String(n).padStart(2, '0');
/** 0 is Monday. */
const weekday = (y, m, d) => (new Date(Date.UTC(y, m, d)).getUTCDay() + 6) % 7;

function inPlace(ev, place) {
  if (place === 'All India') return true;
  if (place === 'Online') return ev.mode !== 'offline';
  return ev.mode === 'offline' && armyEventCityMatches(ev.city, place);
}

/**
 * The Army's events on a month she can touch. Red days have something on; a tap shows what. It
 * reads the event sheet the team already edits, so it is never out of date.
 */
export default function EventMonth({ style }) {
  const { upcoming, loading } = useArmyEventCalendar();
  const [place, setPlace] = useState('All India');
  const events = useMemo(
    () =>
      upcoming
        // Some rows of the sheet have only a time where the title should be.
        .filter((ev) => ev.dateIso && /[a-z]{3}/i.test(ev.title || '') && inPlace(ev, place))
        .sort((a, b) => a.dateIso.localeCompare(b.dateIso) || (a.startHour24 ?? 0) - (b.startHour24 ?? 0)),
    [upcoming, place]
  );
  const [month, setMonth] = useState(null); // 'YYYY-MM' once she turns the page
  const [day, setDay] = useState(null);

  const months = useMemo(() => [...new Set(events.map((ev) => ev.dateIso.slice(0, 7)))], [events]);
  const shown = month && months.includes(month) ? month : months[0];
  const turn = (by) => {
    setMonth(months[months.indexOf(shown) + by]);
    setDay(null);
  };
  const ofMonth = events.filter((ev) => ev.dateIso.startsWith(shown || 'x'));
  const picked = day && ofMonth.some((ev) => ev.dateIso === day) ? day : ofMonth[0]?.dateIso;
  const list = ofMonth.filter((ev) => ev.dateIso === picked);

  return (
    <View style={style}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingLeft: 20, paddingRight: 12 }}>
        {PLACES.map((p) => {
          const on = p === place;
          return (
            <Pressable
              key={p}
              onPress={() => {
                setPlace(p);
                setMonth(null);
                setDay(null);
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, marginRight: 8, borderRadius: 22, borderWidth: 1.5, borderColor: G.ink, backgroundColor: on ? G.ink : 'transparent' }}
            >
              <ILText role="label" color={on ? '#FFFFFF' : G.ink} style={{ fontSize: 14, lineHeight: 19 }}>
                {p}
              </ILText>
            </Pressable>
          );
        })}
      </ScrollView>

      {shown ? (
        <View style={{ marginTop: 16, borderRadius: 26, overflow: 'hidden', backgroundColor: '#FFFDF7' }}>
          <Month
            iso={shown}
            events={ofMonth}
            picked={picked}
            onDay={setDay}
            onBack={months.indexOf(shown) > 0 ? () => turn(-1) : null}
            onNext={months.indexOf(shown) < months.length - 1 ? () => turn(1) : null}
          />
        </View>
      ) : (
        <View style={{ marginTop: 16, borderRadius: 26, backgroundColor: '#FFFDF7', padding: 22 }}>
          <ILText role="title" color={G.ink} style={{ fontFamily: IL_FONTS.displayBold, fontSize: 22, lineHeight: 29 }}>
            {loading ? 'Getting the dates' : place === 'All India' || place === 'Online' ? 'New dates are on their way' : `Nothing in ${place} yet`}
          </ILText>
          <ILText role="body" color={G.body} style={{ marginTop: 6, fontSize: 16, lineHeight: 22 }}>
            {loading ? 'One moment.' : 'Online events are open to you wherever you live.'}
          </ILText>
        </View>
      )}

      {list.map((ev) => (
        <EventCard key={ev.id || `${ev.dateIso}${ev.title}`} ev={ev} />
      ))}
    </View>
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
  const d = Number(ev.dateIso.slice(8, 10));
  const m = Number(ev.dateIso.slice(5, 7)) - 1;
  const day = DAYS[weekday(Number(ev.dateIso.slice(0, 4)), m, d)];
  const offline = ev.mode === 'offline';
  const url = armyEventCalendarUrl(ev);
  const added = useCalendarAdded(url);
  return (
    <View style={{ marginTop: 12, borderRadius: 24, backgroundColor: offline ? '#8E0D13' : G.teal, padding: 20 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <MaterialIcons name={offline ? 'place' : 'videocam'} size={18} color={G.pink} />
        <ILText role="label" color={G.pink} style={{ marginLeft: 6, fontSize: 14, lineHeight: 19 }}>
          {offline ? `In person, ${ev.city || 'ask for the venue'}` : 'Online'}
        </ILText>
      </View>
      <ILText role="title" color="#FFFFFF" style={{ marginTop: 8, fontFamily: IL_FONTS.displayBold, fontSize: 22, lineHeight: 31 }}>
        {ev.title}
      </ILText>
      <ILText role="body" color="#FFFFFF" style={{ marginTop: 4, fontSize: 16, lineHeight: 22 }}>
        {day}, {d} {MONTHS[m]}
        {ev.timeLabel ? `, ${ev.timeLabel}` : ''}
      </ILText>
      {url ? (
        <Pressable
          onPress={() => (added ? openAddedEvent(url) : addToCalendar(url))}
          accessibilityRole="button"
          accessibilityLabel={added ? `${ev.title} is in your calendar. Open it` : `Add ${ev.title} to my calendar`}
          style={{ marginTop: 16, alignSelf: 'flex-start', minHeight: 48, paddingHorizontal: 18, borderRadius: 24, backgroundColor: '#FFFFFF', flexDirection: 'row', alignItems: 'center' }}
        >
          <MaterialIcons name={added ? 'check-circle' : 'event'} size={18} color={added ? '#1B7A4A' : G.ink} />
          <ILText role="label" color={G.ink} style={{ marginLeft: 8, fontSize: 16, lineHeight: 20 }}>
            {added ? 'In your calendar' : 'Add to my calendar'}
          </ILText>
        </Pressable>
      ) : null}
    </View>
  );
}
