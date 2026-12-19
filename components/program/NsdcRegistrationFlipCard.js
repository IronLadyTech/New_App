import React, { useCallback, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import Animated, {
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import ILText from '../il/ILText';
import Pressable from '../il/Press';
import { G, af } from '../../constants/guestTheme';
import { WhiteCard } from '../../screens/lep/LepBits';
import NsdcLogoMark from './NsdcLogoMark';

const FLIP_MS = 480;
const BORDER = '#DCD9CC';
const STRIP = '#FAF9F6';

function PartnerStrip({ compact }) {
  return (
    <View style={[styles.strip, compact && styles.stripCompact]}>
      <NsdcLogoMark size={compact ? 'sm' : 'md'} />
      <ILText role="bodySm" color={G.meta} style={{ marginTop: compact ? 4 : 6, fontSize: 11.5, textAlign: 'center' }}>
        National Skill Development Corporation · Skill India Digital
      </ILText>
    </View>
  );
}

function CardChrome({ compactStrip, eyebrow, flipLabel, children }) {
  return (
    <WhiteCard
      style={{
        borderRadius: 18,
        padding: 0,
        backgroundColor: G.white,
        borderWidth: 1,
        borderColor: BORDER,
        overflow: 'hidden',
      }}
    >
      <PartnerStrip compact={compactStrip} />
      <View style={styles.body}>
        <ILText role="eyebrow" color={G.ink} style={[af, { fontSize: 10, opacity: 0.72 }]}>
          {eyebrow}
        </ILText>
        <View style={{ marginTop: 10 }}>{children}</View>
        <View style={styles.flipRow}>
          <ILText role="label" color={G.cta} style={{ fontSize: 13 }}>
            {flipLabel}
          </ILText>
          <MaterialIcons name="sync" size={16} color={G.cta} />
        </View>
      </View>
    </WhiteCard>
  );
}

/**
 * NSDC registration insight card — white partner layout (not the generic pink flip).
 */
export default function NsdcRegistrationFlipCard({ why, gain, steps }) {
  const spin = useSharedValue(0);
  const [face, setFace] = useState('front');
  const [frontH, setFrontH] = useState(220);
  const [backH, setBackH] = useState(280);

  const slotH = (face === 'front' ? frontH : backH) + 8;

  const measureFront = useCallback((e) => {
    setFrontH(Math.ceil(e.nativeEvent.layout.height));
  }, []);
  const measureBack = useCallback((e) => {
    setBackH(Math.ceil(e.nativeEvent.layout.height));
  }, []);

  const toggle = () => {
    const toBack = spin.value < 0.5;
    // Grow before a taller face rotates in. Shrink only after the shorter face is showing.
    if ((toBack && backH > frontH) || (!toBack && frontH > backH)) {
      setFace(toBack ? 'back' : 'front');
    }
    spin.value = withTiming(toBack ? 1 : 0, { duration: FLIP_MS }, (done) => {
      if (done) runOnJS(setFace)(toBack ? 'back' : 'front');
    });
  };

  const frontFace = useAnimatedStyle(() => ({
    transform: [
      { perspective: 1400 },
      { rotateY: `${interpolate(spin.value, [0, 1], [0, 180])}deg` },
    ],
    backfaceVisibility: 'hidden',
    opacity: spin.value < 0.5 ? 1 : 0,
  }));

  const backFace = useAnimatedStyle(() => ({
    transform: [
      { perspective: 1400 },
      { rotateY: `${interpolate(spin.value, [0, 1], [180, 360])}deg` },
    ],
    backfaceVisibility: 'hidden',
    opacity: spin.value >= 0.5 ? 1 : 0,
  }));

  const front = (
    <CardChrome eyebrow={"What you'll have when you're done"} flipLabel="How to register">
      {why ? (
        <ILText role="bodySm" color={G.body} style={{ fontSize: 14, lineHeight: 21 }}>
          {why}
        </ILText>
      ) : null}
      {gain ? (
        <View style={styles.gain}>
          <ILText role="body" color={G.ink} style={{ fontSize: 15, lineHeight: 22 }}>
            {gain}
          </ILText>
        </View>
      ) : null}
    </CardChrome>
  );

  const back = (
    <CardChrome
      compactStrip
      eyebrow="How to complete it · NSDC registration (mandatory)"
      flipLabel="Back to overview"
    >
      {steps.map((line, idx) => (
        <ILText
          key={idx}
          role="bodySm"
          color={G.ink}
          style={{ marginTop: idx === 0 ? 0 : 10, fontSize: 14, lineHeight: 20 }}
        >
          {idx + 1}. {line}
        </ILText>
      ))}
    </CardChrome>
  );

  return (
    <View style={styles.shell}>
      <View style={styles.measure} pointerEvents="none" accessibilityElementsHidden>
        <View onLayout={measureFront}>{front}</View>
        <View onLayout={measureBack} style={{ marginTop: 8 }}>
          {back}
        </View>
      </View>

      <Pressable
        onPress={toggle}
        accessibilityRole="button"
        accessibilityLabel="NSDC registration overview and steps"
        accessibilityHint="Tap to flip between overview and registration steps"
        accessibilityState={{ expanded: face === 'back' }}
        style={styles.press}
      >
        <View style={[styles.slot, { height: slotH }]}>
          <Animated.View style={[styles.face, frontFace]} collapsable={false} needsOffscreenAlphaCompositing>
            {front}
          </Animated.View>
          <Animated.View style={[styles.face, backFace]} collapsable={false} needsOffscreenAlphaCompositing>
            {back}
          </Animated.View>
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    marginTop: 16,
  },
  measure: {
    position: 'absolute',
    opacity: 0,
    zIndex: -1,
    left: 0,
    right: 0,
    top: 0,
  },
  press: {
    width: '100%',
  },
  slot: {
    width: '100%',
  },
  face: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    width: '100%',
  },
  strip: {
    backgroundColor: STRIP,
    alignItems: 'center',
    paddingTop: 14,
    paddingBottom: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  stripCompact: {
    paddingTop: 10,
    paddingBottom: 8,
  },
  body: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 14,
  },
  gain: {
    marginTop: 12,
    paddingLeft: 12,
    borderLeftWidth: 3,
    borderLeftColor: G.cta,
  },
  flipRow: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: G.line,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
});