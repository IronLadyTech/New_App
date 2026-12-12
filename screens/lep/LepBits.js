import React from 'react';
import { Image, View } from 'react-native';
import Pressable from '../../components/il/Press';
import { MaterialIcons } from '@expo/vector-icons';
import Svg, { Circle } from 'react-native-svg';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import GlassHeader from '../../components/il/GlassHeader';
import ILText from '../../components/il/ILText';
import { G, af } from '../../constants/guestTheme';
import { GUIDE_FACE } from './lepData';
import { PROGRAM_FILTERS, useProgramNav } from '../../context/ProgramNavContext';
import { useAuth } from '../../context/AuthContext';
import { lockedProgramIds } from '../../utils/programAccess';

export { Page, WhiteCard, SectionHead, StatNum, SerifTitle, PillRow } from '../guest/GuestBits';
export { GuestBackBar } from '../guest/GuestBits';

export function LepHeader({
  photoUrl,
  onCalendar,
  onSearch,
  onNotifications,
  onProfile,
  floating = false,
  scrollY,
  inert,
  scrim = true,
  showCalendar,
}) {
  const { profile } = useAuth();
  const url = photoUrl || profile?.photoURL || '';
  const initial = String(profile?.displayName || profile?.email || '?')
    .trim()
    .charAt(0)
    .toUpperCase();
  return (
    <GlassHeader
      onCalendar={onCalendar}
      onSearch={onSearch}
      onNotifications={onNotifications}
      onProfile={onProfile}
      photo={url ? { uri: url } : null}
      initial={initial}
      floating={floating}
      scrollY={scrollY}
      inert={inert}
      scrim={scrim}
      showCalendar={showCalendar}
    />
  );
}

export function DarkHero({ children, style }) {
  return (
    <View
      style={[
        {
          backgroundColor: G.dark,
          borderRadius: 28,
          padding: 20,
          overflow: 'hidden',
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function CoverThumb({ source, height, play, time, timeAlign = 'left', radius = 0 }) {
  return (
    <View
      style={{
        height: height === '100%' || height == null ? undefined : height,
        flex: height === '100%' || height == null ? 1 : undefined,
        width: '100%',
        borderRadius: radius,
        overflow: 'hidden',
        backgroundColor: G.dark,
      }}
    >
      <Image source={source} style={{ position: 'absolute', width: '100%', height: '100%' }} resizeMode="cover" />
      {play ? (
        <View
          style={{
            position: 'absolute',
            right: 10,
            bottom: 10,
            width: 32,
            height: 32,
            borderRadius: 16,
            backgroundColor: G.cta,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <MaterialIcons name="play-arrow" size={18} color="#FFFFFF" />
        </View>
      ) : null}
      {time ? (
        <View
          style={{
            position: 'absolute',
            left: timeAlign === 'left' ? 10 : undefined,
            right: timeAlign === 'right' ? 10 : undefined,
            bottom: 10,
            backgroundColor: 'rgba(0,0,0,0.78)',
            borderRadius: 4,
            paddingHorizontal: 6,
            paddingVertical: 3,
          }}
        >
          <ILText role="eyebrow" color="#FFFFFF" style={[af, { fontSize: 8 }]}>
            {time}
          </ILText>
        </View>
      ) : null}
    </View>
  );
}

export function SoftChip({ children, onDark, icon }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        backgroundColor: onDark ? 'rgba(255,255,255,0.10)' : G.mutedFill,
        borderRadius: 999,
        paddingHorizontal: 10,
        paddingVertical: 5,
      }}
    >
      {icon ? <MaterialIcons name={icon} size={12} color={onDark ? G.pink : G.cta} style={{ marginRight: 6 }} /> : null}
      <ILText role="eyebrow" color={onDark ? G.pink : G.cta} style={[af, { fontSize: 10, letterSpacing: 0.8 }]}>
        {children}
      </ILText>
    </View>
  );
}

/** Weekday streak: red arc = days you opened the app or finished a practice. */
export function WeekRing({ done = 4, total = 5, size = 56 }) {
  const stroke = 4.5;
  const c = size / 2;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const frac = Math.max(0, Math.min(1, done / total));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle cx={c} cy={c} r={r} stroke={G.line} strokeWidth={stroke} fill="none" />
        <Circle
          cx={c}
          cy={c}
          r={r}
          stroke={G.cta}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={`${circ * frac} ${circ}`}
          strokeLinecap="round"
          transform={`rotate(-90 ${c} ${c})`}
        />
      </Svg>
      <ILText role="display" color={G.cta} style={{ fontFamily: IL_FONTS.display, fontSize: 16, lineHeight: 20 }}>
        {done}/{total}
      </ILText>
    </View>
  );
}

export function RedCta({ label, onPress, icon, subtitle, style, disabled }) {
  const stacked = Boolean(subtitle);
  const inactive = disabled || !onPress;
  return (
    <Pressable
      onPress={inactive ? undefined : onPress}
      accessibilityState={{ disabled: inactive }}
      style={({ pressed }) => ({
        backgroundColor: G.cta,
        borderRadius: stacked ? 16 : 999,
        paddingVertical: stacked ? 12 : 14,
        paddingHorizontal: stacked ? 16 : 20,
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'center',
        opacity: inactive ? 0.45 : pressed ? 0.7 : 1,
        transform: [{ scale: !inactive && pressed ? 0.98 : 1 }],
        ...style,
      })}
    >
      {icon ? <MaterialIcons name={icon} size={16} color="#FFFFFF" style={{ marginRight: 8 }} /> : null}
      {stacked ? (
        <View style={{ flex: 1, alignItems: 'center' }}>
          <ILText role="eyebrow" color="#FFFFFF" style={{ fontSize: 11, opacity: 0.92, textAlign: 'center' }}>
            {label}
          </ILText>
          <ILText
            role="label"
            color="#FFFFFF"
            style={{ marginTop: 4, textAlign: 'center', lineHeight: 20 }}
          >
            {subtitle}
          </ILText>
        </View>
      ) : (
        <ILText role="label" color="#FFFFFF" style={{ textAlign: 'center', flexShrink: 1 }}>
          {label}
        </ILText>
      )}
    </Pressable>
  );
}

/** Outline pill — pairs with RedCta on Stitch-style form footers. */
export function OutlineCta({ label, onPress, icon, style, disabled }) {
  const inactive = disabled || !onPress;
  return (
    <Pressable
      onPress={inactive ? undefined : onPress}
      accessibilityState={{ disabled: inactive }}
      style={({ pressed }) => ({
        borderRadius: 999,
        paddingVertical: 12,
        paddingHorizontal: 16,
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: G.line,
        backgroundColor: G.white,
        opacity: inactive ? 0.45 : pressed ? 0.7 : 1,
        ...style,
      })}
    >
      {icon ? (
        <MaterialIcons name={icon} size={16} color={G.ink} style={{ marginRight: 8 }} />
      ) : null}
      <ILText role="label" color={G.ink} style={{ textAlign: 'center', flexShrink: 1 }}>
        {label}
      </ILText>
    </Pressable>
  );
}

export function GuideFace({ size = 40 }) {
  const badge = Math.round(size * 0.42);
  return (
    <View style={{ width: size, height: size }}>
      <Image source={GUIDE_FACE} style={{ width: size, height: size, borderRadius: size / 2 }} />
      <View
        style={{
          position: 'absolute',
          right: -2,
          bottom: -2,
          width: badge,
          height: badge,
          borderRadius: badge / 2,
          backgroundColor: G.pink,
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 2,
          borderColor: G.white,
        }}
      >
        <MaterialIcons name="auto-awesome" size={Math.max(8, badge - 8)} color={G.cta} />
      </View>
    </View>
  );
}

export function WhisperCard({ quote, onPress, onDismiss }) {
  return (
    <View style={{ backgroundColor: G.white, borderRadius: 22, padding: 16, flexDirection: 'row' }}>
      <GuideFace size={44} />
      <View style={{ flex: 1, marginLeft: 12 }}>
        <ILText role="label" color={G.ink} style={[af, { fontSize: 13 }]}>
          IL Guide’s Whisper
          <ILText role="bodySm" color={G.meta}>
            {'  '}· Cohort Guide
          </ILText>
        </ILText>
        <ILText role="body" color={G.body} style={{ marginTop: 6, fontSize: 14, lineHeight: 20 }}>
          “{quote}”
        </ILText>
        {onPress ? (
          <Pressable onPress={onPress} style={{ marginTop: 10 }}>
            <ILText role="label" color={G.cta} style={[af, { fontSize: 13 }]}>
              Open →
            </ILText>
          </Pressable>
        ) : null}
      </View>
      {onDismiss ? (
        <Pressable onPress={onDismiss} hitSlop={8}>
          <MaterialIcons name="close" size={16} color={G.meta} />
        </Pressable>
      ) : null}
    </View>
  );
}

export function CheckRow({ item, last, onPress, locked }) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        flexDirection: 'row',
        paddingVertical: 14,
        borderTopWidth: last ? 0 : 0,
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: G.line,
        alignItems: 'flex-start',
      }}
    >
      <MaterialIcons
        name={locked ? 'lock-outline' : item.done ? 'check-circle' : 'radio-button-unchecked'}
        size={22}
        color={item.done && !locked ? G.ink : '#C8C4B6'}
      />
      <View style={{ marginLeft: 12, flex: 1 }}>
        <ILText role="label" color={G.ink} style={[af, { fontSize: 14, lineHeight: 20 }]}>
          {item.title}
        </ILText>
        {item.meta ? (
          <ILText role="bodySm" color={G.meta} style={{ marginTop: 2, fontSize: 12 }}>
            {item.meta}
          </ILText>
        ) : null}
      </View>
    </Pressable>
  );
}

export function ProgramFilter({ dark }) {
  const { program, setProgram } = useProgramNav();
  const { profile } = useAuth();
  const locked = lockedProgramIds(profile);
  const current = PROGRAM_FILTERS.find((f) => f.id === program)?.label || 'All';
  return (
    <FilterBar
      items={PROGRAM_FILTERS.map((f) => ({ label: f.label, locked: locked.has(f.id) }))}
      value={current}
      onChange={(label) => {
        const hit = PROGRAM_FILTERS.find((f) => f.label === label);
        if (hit && !locked.has(hit.id)) setProgram(hit.id);
      }}
      dark={dark}
    />
  );
}

export function FilterBar({ items, value, onChange, dark }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        backgroundColor: dark ? undefined : G.mutedFill,
        borderRadius: 999,
        padding: 4,
      }}
    >
      {items.map((raw) => {
        const item = typeof raw === 'string' ? raw : raw.label;
        const locked = typeof raw === 'object' && raw.locked;
        const on = item === value;
        return (
          <Pressable
            key={item}
            onPress={() => {
              if (!locked) onChange(item);
            }}
            accessibilityState={{ disabled: locked, selected: on }}
            style={{
              flex: 1,
              minHeight: 36,
              borderRadius: 999,
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'row',
              backgroundColor: on ? G.dark : 'transparent',
              opacity: locked ? 0.45 : 1,
            }}
          >
            {locked ? (
              <MaterialIcons
                name="lock"
                size={12}
                color={on ? '#FFFFFF' : G.meta}
                style={{ marginRight: 4 }}
              />
            ) : null}
            <ILText role="label" color={on ? '#FFFFFF' : G.meta} style={[af, { fontSize: 13 }]}>
              {item}
            </ILText>
          </Pressable>
        );
      })}
    </View>
  );
}

export function UnderlineTabs({ items, value, onChange }) {
  return (
    <View style={{ flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: G.line }}>
      {items.map((item) => {
        const on = item === value;
        return (
          <Pressable
            key={item}
            onPress={() => onChange(item)}
            style={{
              flex: 1,
              alignItems: 'center',
              paddingBottom: 10,
              borderBottomWidth: on ? 2 : 0,
              borderBottomColor: G.cta,
            }}
          >
            <ILText role="label" color={on ? G.ink : G.meta}>
              {item}
            </ILText>
          </Pressable>
        );
      })}
    </View>
  );
}

export function ProgressDark({ kicker, title, percent, foot, right, hideBar }) {
  const showRight = right !== null;
  const rightLabel = right === undefined ? `${percent}%` : right;
  return (
    <View style={{ backgroundColor: G.dark, borderRadius: 24, padding: 20, overflow: 'hidden' }}>
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          right: -40,
          top: -50,
          width: 140,
          height: 140,
          borderRadius: 70,
          backgroundColor: 'rgba(255,255,255,0.06)',
        }}
      />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <ILText role="eyebrow" color={G.pink} style={[af, { fontSize: 10 }]}>
          {kicker}
        </ILText>
        {showRight && rightLabel ? (
          <ILText role="eyebrow" color={G.pink} style={[af, { fontSize: 10 }]}>
            {rightLabel}
          </ILText>
        ) : null}
      </View>
      <ILText
        role="display"
        color="#FFFFFF"
        style={{ marginTop: 10, fontFamily: IL_FONTS.display, fontSize: 28, lineHeight: 34 }}
      >
        {title}
      </ILText>
      {!hideBar ? (
        <View
          style={{
            height: 4,
            borderRadius: 2,
            backgroundColor: 'rgba(255,255,255,0.16)',
            marginTop: 14,
            overflow: 'hidden',
          }}
        >
          <View style={{ width: `${percent}%`, height: 4, backgroundColor: G.cta, borderRadius: 2 }} />
        </View>
      ) : null}
      {foot ? (
        <ILText role="bodySm" color="rgba(255,255,255,0.7)" style={{ marginTop: 12, fontSize: 13 }}>
          {foot}
        </ILText>
      ) : null}
    </View>
  );
}

export function LinkRow({ label, onPress, color = G.cta }) {
  return (
    <Pressable onPress={onPress} hitSlop={6}>
      <ILText role="label" color={color} style={[af, { fontSize: 13 }]}>
        {label}
      </ILText>
    </Pressable>
  );
}

export function Seal({ icon = 'verified' }) {
  return (
    <View style={{ width: 140, height: 140, alignItems: 'center', justifyContent: 'center' }}>
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          width: 128,
          height: 128,
          borderRadius: 28,
          backgroundColor: 'rgba(237,29,36,0.28)',
          transform: [{ rotate: '45deg' }],
        }}
      />
      <View
        style={{
          width: 88,
          height: 88,
          borderRadius: 22,
          backgroundColor: G.cta,
          alignItems: 'center',
          justifyContent: 'center',
          transform: [{ rotate: '45deg' }],
        }}
      >
        <View style={{ transform: [{ rotate: '-45deg' }] }}>
          <MaterialIcons name={icon} size={34} color="#FFFFFF" />
        </View>
      </View>
    </View>
  );
}
