import React from 'react';
import { View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import ILText from '../il/ILText';
import Reanimated from 'react-native-reanimated';
import { SettingsGroup, SettingsRow } from '../il/SettingsList';
import { AnimatedTick, Burst, FillBar, Flicker, TodayPulse, useCascade, usePop } from '../il/ListMotion';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G, af } from '../../constants/guestTheme';
import { LEP_FIVE_RITUALS } from '../../constants/lepFiveRituals';

const DOW = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const FLAME = '#EA580C';
const RITUAL_ICONS = {
  mirror: 'face-retouching-natural',
  agame: 'emoji-events',
  request: 'record-voice-over',
  gratitude: 'favorite-border',
  bhag: 'flag',
};

/** Her streak and this week, in one white card. */
export function StreakSummary({ streak }) {
  const lit = streak.currentStreak > 0;
  const cascade = useCascade();
  const pop = usePop();
  return (
    <Reanimated.View entering={cascade(0)} style={{ backgroundColor: G.white, borderRadius: 18, padding: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View
          style={{
            width: 52,
            height: 52,
            borderRadius: 14,
            backgroundColor: lit ? '#FFEDD5' : G.mutedFill,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Flicker on={lit}>
            <MaterialIcons name="local-fire-department" size={30} color={lit ? FLAME : G.meta} />
          </Flicker>
        </View>
        <View style={{ flex: 1, marginLeft: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
            <ILText role="display" color={G.ink} style={[af, { fontFamily: IL_FONTS.display, fontSize: 32, lineHeight: 38 }]}>
              {streak.currentStreak}
            </ILText>
            <ILText role="label" color={G.meta} style={[af, { fontSize: 15, marginLeft: 6 }]}>
              day streak
            </ILText>
          </View>
          <ILText role="bodySm" color={G.meta} style={[af, { fontSize: 13 }]}>
            {lit
              ? streak.todayActive
                ? 'Today counted. See you tomorrow.'
                : 'One practice today keeps it going.'
              : 'One practice or ritual today starts it.'}
          </ILText>
        </View>
      </View>
      <View style={{ height: 1, backgroundColor: G.line, marginVertical: 14 }} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {(streak.weekdays || []).map((iso, i) => {
          const on = !!streak.weekFilled?.[i];
          const today = iso === streak.today;
          return (
            <View key={iso} style={{ alignItems: 'center' }}>
              {today && !on ? <TodayPulse size={34} /> : null}
              <Reanimated.View
                entering={on ? pop(i) : undefined}
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 17,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: on ? G.cta : G.mutedFill,
                  borderWidth: today && !on ? 2 : 0,
                  borderColor: G.dark,
                }}
              >
                {on ? <MaterialIcons name="check" size={17} color="#FFFFFF" /> : null}
              </Reanimated.View>
              <ILText role="label" color={today ? G.ink : G.meta} style={[af, { fontSize: 11, marginTop: 5 }]}>
                {DOW[i]}
              </ILText>
            </View>
          );
        })}
      </View>
      <ILText role="bodySm" color={G.meta} style={[af, { fontSize: 12, marginTop: 10, textAlign: 'center' }]}>
        {`${streak.weekActiveDays} of ${streak.weekTotal} active days this week`}
      </ILText>
    </Reanimated.View>
  );
}

/** How far through each program she is. */
export function ProgramsGroup({ programs, order = 1 }) {
  return (
    <SettingsGroup label="Programs" order={order}>
      {programs.map((p, i) => (
        <SettingsRow
          key={p.label}
          icon="school"
          tint="#E4EFEF"
          iconColor={G.dark}
          label={p.label}
          last={i === programs.length - 1}
          right={
            <View style={{ alignItems: 'flex-end' }}>
              <ILText role="label" color={G.ink} style={[af, { fontSize: 14 }]}>
                {`${p.percent}%`}
              </ILText>
              <View style={{ marginTop: 6 }}>
                <FillBar percent={p.percent} delay={400 + i * 150} />
              </View>
            </View>
          }
        />
      ))}
    </SettingsGroup>
  );
}

const PHASE_LOOK = {
  stamped: { icon: 'check', tint: G.cta, color: '#FFFFFF', value: 'Done', tone: 'good' },
  current: { icon: 'radio-button-checked', tint: G.dark, color: '#FFFFFF', value: 'Now', tone: 'action' },
  open: { icon: 'pending-actions', tint: G.pink, color: G.cta, value: 'To finish', tone: 'action' },
  locked: { icon: 'lock-outline', tint: G.mutedFill, color: G.meta, value: 'Opens later', tone: null },
};

/** Every LEP phase as a row: done, now, to finish, or opens later. */
export function PhasesGroup({ stamps, onOpen, order = 2 }) {
  const done = stamps.filter((s) => s.state === 'stamped').length;
  return (
    <SettingsGroup order={order} label={`Phases · ${done} of ${stamps.length} done`} note="A phase is done when every task in it is done.">
      {stamps.map((s, i) => {
        const look = PHASE_LOOK[s.state] || PHASE_LOOK.locked;
        return (
          <SettingsRow
            key={s.id}
            icon={look.icon}
            tint={look.tint}
            iconColor={look.color}
            label={s.label}
            value={look.value}
            valueTone={look.tone}
            last={i === stamps.length - 1}
            onPress={s.state === 'locked' || !onOpen ? undefined : () => onOpen(s.id)}
          />
        );
      })}
    </SettingsGroup>
  );
}

/** Today's 5 rituals as a checklist: tap a row when it is done, tap again to undo. */
export function RitualsTodayList({ grid, today, todayMarks, weekMarks, toggleRitual, unmarkRitual, label = '5 Daily Rituals today', order = 3 }) {
  // All five ticked while she is on the screen: a small burst, once.
  const [burst, setBurst] = React.useState(0);
  const prev = React.useRef(todayMarks || 0);
  React.useEffect(() => {
    if ((todayMarks || 0) >= 5 && prev.current < 5) setBurst((n) => n + 1);
    prev.current = todayMarks || 0;
  }, [todayMarks]);
  const markedToday = (id) => !!(grid || []).find((r) => r.id === id)?.days?.find((d) => d.iso === today)?.marked;
  return (
    <View>
    <SettingsGroup
      order={order}
      label={`${label} · ${todayMarks || 0} of 5`}
      note={(todayMarks || 0) >= 5 ? `All five done today. This week ${weekMarks || 0} of 35 marks.` : `This week ${weekMarks || 0} of 35 marks.`}
    >
      {LEP_FIVE_RITUALS.map((r, i) => {
        const on = markedToday(r.id);
        return (
          <SettingsRow
            key={r.id}
            icon={RITUAL_ICONS[r.id] || 'circle'}
            tint={on ? G.pink : G.mutedFill}
            iconColor={on ? G.cta : G.ink}
            label={r.title}
            last={i === LEP_FIVE_RITUALS.length - 1}
            accessibilityState={{ checked: on }}
            onPress={() => (on ? unmarkRitual(r.id, today) : toggleRitual(r.id, today))}
            right={<AnimatedTick on={on} />}
          />
        );
      })}
    </SettingsGroup>
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 40 }}>
      <Burst play={burst} />
    </View>
    </View>
  );
}
