import React, { useEffect } from 'react';
import { View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import Pressable from './Press';
import ILText from './ILText';
import Reanimated, {
  FadeIn,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { G, af } from '../../constants/guestTheme';
import { useCascade } from './ListMotion';

/** Grouped white list with a small heading, like a phone's Settings app. */
export function SettingsGroup({ label, note, children, order = 0 }) {
  const cascade = useCascade();
  return (
    <Reanimated.View entering={cascade(order)} style={{ marginTop: 22 }}>
      <ILText role="label" color={G.meta} style={[af, { fontSize: 13, marginLeft: 4, marginBottom: 8 }]}>
        {label}
      </ILText>
      <View style={{ backgroundColor: G.white, borderRadius: 18, overflow: 'hidden' }}>{children}</View>
      {note ? (
        <ILText role="bodySm" color={G.meta} style={{ fontSize: 12, lineHeight: 17, marginTop: 6, marginHorizontal: 4 }}>
          {note}
        </ILText>
      ) : null}
    </Reanimated.View>
  );
}

/** One row: tinted icon, label, value on the right, chevron. */
export function SettingsRow({ icon, tint, iconColor, label, sub, value, valueTone, optional, fillable, dot, expanded, last, onPress, right, accessibilityState }) {
  const empty = fillable && !value;
  const valueColor = valueTone === 'good' ? '#1B7A4A' : valueTone === 'action' || empty ? G.cta : G.meta;
  const shown = value || (!fillable ? '' : optional ? 'Optional' : 'Add');
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={`${label}${value ? `: ${value}` : ''}`}
      accessibilityState={accessibilityState}
      style={{ flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingLeft: 14 }}
    >
      <View style={{ width: 32, height: 32, borderRadius: 9, backgroundColor: tint, alignItems: 'center', justifyContent: 'center' }}>
        <MaterialIcons name={icon} size={18} color={iconColor} />
      </View>
      <View
        style={{
          flex: 1,
          marginLeft: 12,
          minHeight: 56,
          flexDirection: 'row',
          alignItems: 'center',
          paddingRight: 12,
          borderBottomWidth: last ? 0 : 1,
          borderBottomColor: G.line,
        }}
      >
        <View style={{ flexShrink: 1, paddingVertical: sub ? 8 : 0 }}>
          <ILText role="label" color={G.ink} style={[af, { fontSize: 15 }]}>
            {label}
          </ILText>
          {sub ? (
            <ILText role="bodySm" color={G.meta} style={[af, { fontSize: 12, marginTop: 2 }]}>
              {sub}
            </ILText>
          ) : null}
        </View>
        {right ? (
          <View style={{ flex: 1, alignItems: 'flex-end' }}>{right}</View>
        ) : (
        <ILText
          role="bodySm"
          color={optional && !value ? G.meta : valueColor}
          numberOfLines={1}
          style={[af, { flex: 1, textAlign: 'right', marginLeft: 12, fontSize: 14 }]}
        >
          {shown}
        </ILText>
        )}
        {dot ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: G.cta, marginLeft: 8 }} /> : null}
        {right || !onPress ? null : (
          <MaterialIcons name={expanded ? 'expand-less' : 'chevron-right'} size={20} color={G.meta} style={{ marginLeft: 4 }} />
        )}
      </View>
    </Pressable>
  );
}

/**
 * A row that opens in place to show its answer: the chevron turns and the text fades in under
 * the question, so she sees where it came from. Used for FAQs and the privacy summary.
 */
export function SettingsDisclosure({ icon, tint, iconColor, label, open, onToggle, last, children }) {
  const reduce = useReducedMotion();
  const turn = useSharedValue(open ? 1 : 0);
  useEffect(() => {
    turn.value = reduce ? (open ? 1 : 0) : withSpring(open ? 1 : 0, { damping: 16, stiffness: 220 });
  }, [open, reduce]);
  const chevron = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value * 180}deg` }] }));
  return (
    <View style={{ borderBottomWidth: last ? 0 : 1, borderBottomColor: G.line }}>
      <Pressable
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ expanded: !!open }}
        style={{ flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingHorizontal: 14, paddingVertical: 10 }}
      >
        {icon ? (
          <View style={{ width: 32, height: 32, borderRadius: 9, backgroundColor: tint, alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
            <MaterialIcons name={icon} size={18} color={iconColor} />
          </View>
        ) : null}
        <ILText role="label" color={G.ink} style={[af, { flex: 1, fontSize: 15, lineHeight: 21 }]}>
          {label}
        </ILText>
        <Reanimated.View style={[{ marginLeft: 8 }, chevron]}>
          <MaterialIcons name="expand-more" size={22} color={open ? G.cta : G.meta} />
        </Reanimated.View>
      </Pressable>
      {open ? (
        <Reanimated.View
          entering={reduce ? undefined : FadeIn.duration(240)}
          style={{ paddingLeft: icon ? 58 : 14, paddingRight: 16, paddingBottom: 14, marginTop: -2 }}
        >
          {children}
        </Reanimated.View>
      ) : null}
    </View>
  );
}

/** Plain answer text inside a disclosure. */
export function SettingsAnswer({ children }) {
  return (
    <ILText role="bodySm" color={G.body} style={{ fontSize: 14, lineHeight: 21 }}>
      {children}
    </ILText>
  );
}
