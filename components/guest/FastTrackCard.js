import React from 'react';
import { View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { nextBmBatches, reserveFastTrack } from './BmDirectStart';
import FastTrackVideo from './FastTrackVideo';

const RED = '#C8161D';

/**
 * The 100 Board Members Fast Track head, in Suvarna's voice: blunt, about the seat
 * she has earned, and free. Shared by Home and the 100 Board Members page.
 */
export function FastTrackHead({ light = true }) {
  const ink = light ? '#FFFFFF' : '#113744';
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ backgroundColor: light ? '#FFFFFF' : RED, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 4, transform: [{ rotate: '-4deg' }] }}>
          <ILText role="label" color={light ? RED : '#FFFFFF'} maxFontSizeMultiplier={1} style={{ fontSize: 16, lineHeight: 20, letterSpacing: 3 }}>
            FREE
          </ILText>
        </View>
        <ILText role="bodySm" color={light ? 'rgba(255,255,255,0.85)' : '#5B6B70'} style={{ marginLeft: 12, flex: 1, fontSize: 12, lineHeight: 16, letterSpacing: 1 }}>
          100 BOARD MEMBERS · FAST TRACK
        </ILText>
      </View>
      <ILText role="title" color={ink} accessibilityRole="header" style={{ marginTop: 14, fontFamily: IL_FONTS.displayBold, fontSize: 30, lineHeight: 35 }}>
        You’ve Done the Work.{'\n'}Now Take the Chair.
      </ILText>
      <ILText role="body" color={light ? 'rgba(255,255,255,0.9)' : '#3D4F55'} style={{ marginTop: 8, fontSize: 16, lineHeight: 22 }}>
        Nobody hands you a board seat. In two days, you set your BHAG and say who you are, out loud.
      </ILText>
    </View>
  );
}

/** Day 1 and Day 2, one line each. */
export function TwoDays({ light = true }) {
  const ink = light ? '#FFFFFF' : '#113744';
  const soft = light ? 'rgba(255,255,255,0.8)' : '#5B6B70';
  return (
    <View>
      {[
        ['Day 1', 'Your BHAG', 'Set the big goal that scares you', false],
        ['Day 2', 'Your Brand Statement', 'Live with us, 8–9 PM', true],
      ].map(([d, t, s, live], i) => (
        <View key={d} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: light ? 'rgba(255,255,255,0.25)' : '#DCD7C8' }}>
          <View style={{ width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', backgroundColor: live ? (light ? '#FFFFFF' : RED) : 'transparent', borderWidth: live ? 0 : 1.5, borderColor: light ? 'rgba(255,255,255,0.6)' : '#113744' }}>
            <ILText role="label" color={live ? (light ? RED : '#FFFFFF') : ink} maxFontSizeMultiplier={1} style={{ fontSize: 13, lineHeight: 17 }}>
              {d}
            </ILText>
          </View>
          <View style={{ flex: 1, marginLeft: 14 }}>
            <ILText role="title" color={ink} maxFontSizeMultiplier={1.1} style={{ fontFamily: IL_FONTS.displayBold, fontSize: 19, lineHeight: 24 }}>
              {t}
            </ILText>
            <ILText role="bodySm" color={soft} style={{ fontSize: 14, lineHeight: 19 }}>
              {live ? '● ' : ''}
              {s}
            </ILText>
          </View>
        </View>
      ))}
    </View>
  );
}

/** One batch as a ticket stub: "21 → 22 Dec". Tapping reserves it. */
function BatchChip({ b }) {
  const n1 = b.d1.split(' ')[1];
  const [, n2, m2] = b.d2.split(' ');
  return (
    <Pressable
      onPress={() => reserveFastTrack(b)}
      accessibilityRole="button"
      accessibilityLabel={`Reserve my free seat, ${b.name}: ${b.d1} and ${b.d2}. Opens WhatsApp.`}
      style={{ flex: 1, minHeight: 64, borderRadius: 16, backgroundColor: '#FFFFFF', paddingHorizontal: 12, paddingVertical: 10, justifyContent: 'center' }}
    >
      <ILText role="bodySm" color="#5B6B70" maxFontSizeMultiplier={1.1} style={{ fontSize: 12, lineHeight: 16 }}>
        {b.short}
      </ILText>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
        <ILText role="label" color="#113744" maxFontSizeMultiplier={1.1} style={{ fontSize: 16, lineHeight: 21 }}>
          {n1}
        </ILText>
        <MaterialIcons name="arrow-forward" size={14} color={RED} style={{ marginHorizontal: 4 }} />
        <ILText role="label" color={RED} maxFontSizeMultiplier={1.1} style={{ fontSize: 16, lineHeight: 21 }}>
          {n2} {m2}
        </ILText>
      </View>
      <ILText role="label" color={RED} maxFontSizeMultiplier={1.1} style={{ marginTop: 2, fontSize: 13, lineHeight: 17 }}>
        Reserve free →
      </ILText>
    </Pressable>
  );
}

/** Home: head in Suvarna's voice, then the video, then the two days and this week's batches. */
export default function FastTrackCard({ onMore }) {
  const batches = nextBmBatches().sort((a, b) => a.day1 - b.day1);
  return (
    <View style={{ borderRadius: 28, overflow: 'hidden', backgroundColor: RED, padding: 20 }}>
      <FastTrackHead />
      <FastTrackVideo style={{ marginTop: 18 }} />
      <View style={{ marginTop: 14 }}>
        <TwoDays />
      </View>
      <ILText role="label" color="#FFFFFF" style={{ marginTop: 10, fontSize: 14, lineHeight: 19 }}>
        Pick your two days
      </ILText>
      <View style={{ flexDirection: 'row', marginTop: 8 }}>
        {batches.map((b, i) => (
          <View key={b.name} style={{ flex: 1, marginLeft: i ? 10 : 0 }}>
            <BatchChip b={b} />
          </View>
        ))}
      </View>
      <Pressable
        onPress={onMore}
        accessibilityRole="button"
        accessibilityLabel="See the 100 Board Members program"
        style={{ marginTop: 8, minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}
      >
        <ILText role="label" color="#FFFFFF" style={{ fontSize: 15, lineHeight: 20, textDecorationLine: 'underline' }}>
          See the full program
        </ILText>
        <MaterialIcons name="arrow-forward" size={16} color="#FFFFFF" style={{ marginLeft: 6 }} />
      </Pressable>
    </View>
  );
}
