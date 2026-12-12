import React, { useEffect, useRef } from 'react';
import Reanimated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { View } from 'react-native';
import Pressable from '../../components/il/Press';
import { MaterialIcons } from '@expo/vector-icons';
import Svg, { Circle, Path } from 'react-native-svg';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import ILText from '../../components/il/ILText';
import { G, af } from '../../constants/guestTheme';
import { GlassBackBar } from '../../components/il/GlassHeader';

export function Page({ children }) {
  return <View style={{ flex: 1, backgroundColor: G.page }}>{children}</View>;
}

export function RedOrb({ size = 144 }) {
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        width: size,
        height: size,
        borderRadius: size / 2,
        right: -40,
        top: -40,
        backgroundColor: 'rgba(237,29,36,0.25)',
      }}
    />
  );
}

export function DarkCard({ children, style }) {
  return (
    <View
      style={[
        {
          borderRadius: 20,
          backgroundColor: G.dark,
          padding: 20,
          overflow: 'hidden',
        },
        style,
      ]}
    >
      <RedOrb />
      {children}
    </View>
  );
}

export function Kicker({ children, onDark }) {
  return (
    <View
      style={{
        alignSelf: 'flex-start',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 999,
        backgroundColor: onDark ? 'rgba(255,255,255,0.10)' : 'rgba(237,29,36,0.10)',
      }}
    >
      <ILText
        role="eyebrow"
        color={onDark ? '#FFFFFF' : G.cta}
        style={[af, { fontSize: 12, lineHeight: 13, letterSpacing: 1.2 }]}
      >
        {children}
      </ILText>
    </View>
  );
}

export function SeeAll({ label, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={{ marginTop: 14, minHeight: 52, borderRadius: 26, borderWidth: 1.5, borderColor: G.ink, alignItems: 'center', justifyContent: 'center' }}
    >
      <ILText role="label" color={G.ink} style={{ fontSize: 16, lineHeight: 20 }}>
        {label}
      </ILText>
    </Pressable>
  );
}

export function SectionHead({ title, sub, light, accent, onAccent }) {
  if (sub || light)
    return (
      <View>
        <ILText
          role="title"
          color={light ? '#FFFFFF' : G.ink}
          accessibilityRole="header"
          style={{ fontFamily: IL_FONTS.displayBold, fontSize: 28, lineHeight: 36, letterSpacing: -0.5 }}
        >
          {title}
        </ILText>
        {sub ? (
          <ILText role="bodySm" color={light ? '#FFFFFF' : G.body} style={{ marginTop: 5, fontSize: 16, lineHeight: 22 }}>
            {sub}
          </ILText>
        ) : null}
      </View>
    );
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
      }}
    >
      <ILText
        role="title"
        color={G.ink}
        style={{ fontFamily: IL_FONTS.displayBold, fontSize: 18, lineHeight: 24, letterSpacing: -0.3, flex: 1 }}
      >
        {title}
      </ILText>
      {accent && onAccent ? (
        <Pressable onPress={onAccent} accessibilityRole="button" hitSlop={10}>
          <ILText role="label" color={G.cta} style={[af, { fontSize: 12, lineHeight: 14, marginLeft: 8 }]}>
            {accent}
          </ILText>
        </Pressable>
      ) : accent ? (
        <ILText role="label" color={G.cta} style={[af, { fontSize: 12, lineHeight: 14, marginLeft: 8 }]}>
          {accent}
        </ILText>
      ) : null}
    </View>
  );
}

export function WhiteCard({ children, style, dashed, onPress }) {
  const inner = (
    <View
      style={[
        {
          backgroundColor: dashed ? 'rgba(247,246,228,0.60)' : G.white,
          borderRadius: 16,
          borderWidth: 1,
          borderColor: dashed ? G.dash : G.line,
          borderStyle: dashed ? 'dashed' : 'solid',
        },
        style,
      ]}
    >
      {children}
    </View>
  );
  if (!onPress) return inner;
  return (
    <Pressable onPress={onPress} accessibilityRole="button">
      {inner}
    </Pressable>
  );
}

export function FindCta({ kicker, title, body, onPress, ctaLabel = 'Find my registration', flat }) {
  return (
    <View
      style={flat ? null : {
        marginTop: 24,
        borderRadius: 24,
        backgroundColor: G.pink,
        padding: 20,
      }}
    >
      {kicker ? (
        <ILText
          role="eyebrow"
          color={G.cta}
          style={[af, { fontSize: 12, lineHeight: 13, letterSpacing: 1.4 }]}
        >
          {kicker}
        </ILText>
      ) : null}
      <ILText
        role="title"
        color={G.ink}
        style={{ marginTop: kicker ? 8 : 0, fontFamily: IL_FONTS.displayBold, fontSize: 22, lineHeight: 28 }}
      >
        {title}
      </ILText>
      <ILText
        role="bodySm"
        color={G.ink}
        style={{ marginTop: 8, fontSize: 16, lineHeight: 22 }}
      >
        {body}
      </ILText>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={ctaLabel}
        style={({ pressed }) => ({
          marginTop: 16,
          width: '100%',
          paddingVertical: 14,
          borderRadius: 999,
          backgroundColor: G.dark,
          alignItems: 'center',
          opacity: pressed ? 0.92 : 1,
        })}
      >
        <ILText role="label" color="#FFFFFF" style={{ fontSize: 14, lineHeight: 18 }}>
          {ctaLabel}
        </ILText>
      </Pressable>
    </View>
  );
}

export function PillRow({ items, value, onChange }) {
  return (
    <View style={{ flexDirection: 'row' }}>
      {items.map((item) => {
        const active = item === value;
        return (
          <Pressable
            key={item}
            onPress={() => onChange?.(item)}
            style={{
              marginRight: 8,
              paddingHorizontal: 14,
              paddingVertical: 6,
              borderRadius: 999,
              backgroundColor: active ? G.cta : G.white,
              borderWidth: 1,
              borderColor: active ? G.cta : G.line,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <ILText
                role="label"
                color={active ? '#FFFFFF' : G.ink}
                style={[af, { fontSize: 12, lineHeight: 16 }]}
              >
                {item}
              </ILText>
              {active ? (
                <View
                  style={{
                    width: 5,
                    height: 5,
                    borderRadius: 3,
                    backgroundColor: '#FFFFFF',
                    marginLeft: 6,
                  }}
                />
              ) : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

export function ActionLabel({ children }) {
  return (
    <ILText role="label" color={G.cta} style={[af, { fontSize: 12, lineHeight: 14 }]}>
      {children}
    </ILText>
  );
}

export const fillAbs = { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 };

const tabular = { fontVariant: ['lining-nums', 'tabular-nums'] };

/** Big proof figures — Playfair 700, lining/tabular, as in the approval mockups. */
export function StatNum({ children, color = G.ink, size = 26, style }) {
  return (
    <ILText
      role="display"
      color={color}
      style={[
        tabular,
        {
          fontFamily: IL_FONTS.displayBold,
          fontSize: size,
          lineHeight: size + 4,
          letterSpacing: -0.5,
        },
        style,
      ]}
    >
      {children}
    </ILText>
  );
}

/** Principle / step indices (01, 02) — Playfair 700 roman, as in the MC grid. */
export function StepNum({ children, color = G.cta, size = 20, style }) {
  return (
    <ILText
      role="display"
      color={color}
      style={[
        tabular,
        {
          fontFamily: IL_FONTS.displayBold,
          fontSize: size,
          lineHeight: size + 4,
          letterSpacing: -0.3,
        },
        style,
      ]}
    >
      {children}
    </ILText>
  );
}

/** Q1–Q4 — Playfair 700 roman so Q does not read as O. */
export function QuarterNum({ children, color = G.ink, size = 24, style }) {
  return (
    <ILText
      role="display"
      color={color}
      style={[
        tabular,
        {
          fontFamily: IL_FONTS.displayBold,
          fontSize: size,
          lineHeight: size + 4,
          letterSpacing: 0,
        },
        style,
      ]}
    >
      {children}
    </ILText>
  );
}

export function SerifTitle({ children, color = G.ink, size = 16, style }) {
  return (
    <ILText
      role="title"
      color={color}
      style={[
        {
          fontFamily: IL_FONTS.displayBold,
          fontSize: size,
          lineHeight: size + 5,
          letterSpacing: -0.2,
        },
        style,
      ]}
    >
      {children}
    </ILText>
  );
}

export function WorthTrack({ value = 0.42 }) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <View style={{ height: 18, justifyContent: 'center', marginTop: 12 }}>
      <View style={{ height: 4, borderRadius: 2, backgroundColor: '#E4E0D4' }}>
        <View
          style={{
            width: `${pct}%`,
            height: 4,
            borderRadius: 2,
            backgroundColor: G.cta,
          }}
        />
      </View>
      <View
        style={{
          position: 'absolute',
          left: `${pct}%`,
          marginLeft: -9,
          width: 18,
          height: 18,
          borderRadius: 9,
          backgroundColor: G.cta,
        }}
      />
    </View>
  );
}

export function PinkDisc({ name, size = 36 }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: G.pink,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <MaterialIcons name={name} size={Math.round(size * 0.45)} color={G.cta} />
    </View>
  );
}

export function PlayDisc({ size = 48 }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: G.cta,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <MaterialIcons name="play-arrow" size={Math.round(size * 0.58)} color="#FFFFFF" />
    </View>
  );
}

export function PillBtn({ label, onPress, tone = 'red', style }) {
  const bg = tone === 'red' ? G.cta : tone === 'dark' ? G.dark : tone === 'white' ? '#FFFFFF' : 'transparent';
  const color = tone === 'white' || tone === 'ghost' ? (tone === 'ghost' ? '#FFFFFF' : G.ink) : '#FFFFFF';
  const border = tone === 'ghost' ? { borderWidth: 1, borderColor: 'rgba(255,255,255,0.55)' } : tone === 'outline' ? { borderWidth: 1, borderColor: G.cta, backgroundColor: 'transparent' } : null;
  const textColor = tone === 'outline' ? G.cta : color;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        {
          paddingVertical: 12,
          paddingHorizontal: 18,
          borderRadius: 999,
          backgroundColor: tone === 'outline' ? 'transparent' : bg,
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          opacity: pressed ? 0.9 : 1,
        },
        border,
        style,
      ]}
    >
      <ILText role="label" color={textColor} style={{ fontSize: 14 }}>
        {label}
      </ILText>
    </Pressable>
  );
}

export function GuestBackBar(props) {
  return <GlassBackBar {...props} />;
}

/** MBW hero: thin ring, red arc Q1→Q2, Q nodes, Playfair “1 year”. */
/**
 * The MBW year as a campaign ring. On first show the red line draws the whole year (Q1 to Q4),
 * lighting each quarter as it passes, then settles on the selected one; choosing a quarter sweeps
 * the line to it, and quarters already passed stay lit. All on the UI thread (Reanimated);
 * reduced motion skips the opening draw. With `onSelect`, each quarter node is tappable.
 */
const AnimatedRingCircle = Reanimated.createAnimatedComponent(Circle);
const RING_NODE = 36;

function RingNode({ i, label, x, y, progress, on, onPress }) {
  const lit = useAnimatedStyle(() => {
    const passed = progress.value > i * 0.25 + 0.001;
    return {
      backgroundColor: passed ? G.cta : G.dark,
      borderWidth: passed ? 0 : 2,
      transform: [{ scale: withTiming(on ? 1.14 : 1, { duration: 220 }) }],
    };
  }, [on, i]);
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      pressFeedback={false}
      hitSlop={10}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`Quarter ${i + 1}`}
      accessibilityState={onPress ? { selected: on } : undefined}
      style={{ position: 'absolute', left: x - RING_NODE / 2, top: y - RING_NODE / 2, width: RING_NODE, height: RING_NODE }}
    >
      <Reanimated.View
        style={[
          {
            width: RING_NODE,
            height: RING_NODE,
            borderRadius: RING_NODE / 2,
            borderColor: '#FFFFFF',
            alignItems: 'center',
            justifyContent: 'center',
          },
          lit,
        ]}
      >
        <ILText
          role="label"
          color="#FFFFFF"
          style={[af, { fontFamily: IL_FONTS.displayBold, fontSize: 12, lineHeight: 13, letterSpacing: 0 }]}
        >
          {label}
        </ILText>
      </Reanimated.View>
    </Pressable>
  );
}

export function YearRing({ size = 216, active = 0, onSelect }) {
  const stroke = 3;
  const c = size / 2;
  const r = (size - RING_NODE) / 2 - 2;
  const circumference = 2 * Math.PI * r;
  const reduced = useReducedMotion();
  const progress = useSharedValue(reduced ? (active + 1) / 4 : 0);
  const intro = useRef(!reduced);

  useEffect(() => {
    const target = (active + 1) / 4;
    if (intro.current) {
      intro.current = false;
      // The one opening moment: draw the full year, then settle on her quarter.
      progress.value = withSequence(
        withDelay(250, withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.cubic) })),
        withDelay(350, withTiming(target, { duration: 600, easing: Easing.out(Easing.cubic) }))
      );
      return;
    }
    progress.value = withTiming(target, { duration: 420, easing: Easing.out(Easing.cubic) });
  }, [active]);

  const arcProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - progress.value),
  }));

  const nodes = ['Q1', 'Q2', 'Q3', 'Q4'].map((label, i) => {
    const rad = ((-90 + i * 90) * Math.PI) / 180;
    return { label, i, x: c + r * Math.cos(rad), y: c + r * Math.sin(rad) };
  });

  return (
    <View style={{ width: size, height: size, marginTop: 22, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle cx={c} cy={c} r={r} stroke="rgba(255,255,255,0.22)" strokeWidth={2.5} fill="none" />
        <AnimatedRingCircle
          cx={c}
          cy={c}
          r={r}
          stroke={G.cta}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          rotation={-90}
          originX={c}
          originY={c}
          animatedProps={arcProps}
        />
      </Svg>
      {nodes.map((n) => (
        <RingNode
          key={n.label}
          i={n.i}
          label={n.label}
          x={n.x}
          y={n.y}
          progress={progress}
          on={n.i === active}
          onPress={onSelect ? () => onSelect(n.i) : undefined}
        />
      ))}
      <View style={{ alignItems: 'center', marginTop: 2 }}>
        <ILText
          role="display"
          color="#FFFFFF"
          style={{ fontFamily: IL_FONTS.displayBold, fontSize: 28, lineHeight: 32, letterSpacing: -0.6 }}
        >
          1 year
        </ILText>
        <ILText role="bodySm" color="rgba(255,255,255,0.62)" style={{ marginTop: 4, fontSize: 12, lineHeight: 14 }}>
          4 quarters
        </ILText>
      </View>
    </View>
  );
}
