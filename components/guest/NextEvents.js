import React, { useMemo } from 'react';
import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import { DriftImage } from './HomeMotion';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G } from '../../constants/guestTheme';
import { HERO } from '../../screens/guest/guestData';
import { useArmyEventCalendar } from '../../hooks/useArmyEventCalendar';

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * The movement, then its next three dates as calendar leaves pinned to the picture. Dates come
 * from the Army event sheet (the same one Engage shows), so nothing here goes out of date.
 */
export default function NextEvents({ onAll, bare, style }) {
  const { upcoming } = useArmyEventCalendar();
  const next = useMemo(
    () =>
      upcoming
        // Some rows of the sheet have only a time where the title should be.
        .filter((ev) => /[a-z]{3}/i.test(ev.title || ''))
        .sort((a, b) => String(a.dateIso).localeCompare(String(b.dateIso))).slice(0, 3),
    [upcoming]
  );
  return (
    <View style={style}>
      <View style={{ borderRadius: bare ? 0 : 26, overflow: 'hidden', backgroundColor: G.ink }}>
        <DriftImage source={HERO} height={360} />
        <LinearGradient
          colors={['rgba(17,55,68,0.05)', 'rgba(10,32,40,0.92)']}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 360 }}
        />
        <View style={{ height: 290, padding: 20, justifyContent: 'flex-end' }}>
          <ILText
            role="title"
            color="#FFFFFF"
            accessibilityRole="header"
            style={{ fontFamily: IL_FONTS.displayBold, fontSize: 28, lineHeight: 35, letterSpacing: -0.5 }}
          >
            You don’t do this alone.
          </ILText>
          <ILText role="bodySm" color="#FFFFFF" style={{ marginTop: 6, fontSize: 14, lineHeight: 20 }}>
            Iron Lady women meet online and in cities across India. Come and see.
          </ILText>
        </View>
        <View style={{ backgroundColor: '#0A2028', paddingHorizontal: 14, paddingBottom: bare ? 0 : 18 }}>
          {next.length ? (
            <View style={{ flexDirection: 'row', marginBottom: 16 }}>
              {next.map((ev, i) => (
                <Leaf key={ev.id || `${ev.dateIso}${i}`} ev={ev} tilt={[-2.5, 1.5, -1][i]} onPress={onAll} />
              ))}
            </View>
          ) : null}
          <Pressable
            onPress={onAll}
            accessibilityRole="button"
            style={{ minHeight: 52, borderRadius: 26, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}
          >
            <ILText role="label" color={G.ink} style={{ fontSize: 16, lineHeight: 20 }}>
              See all events
            </ILText>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function Leaf({ ev, tilt, onPress }) {
  const day = Number(ev.dateIso.slice(8, 10));
  const mon = MON[Number(ev.dateIso.slice(5, 7)) - 1];
  const place = ev.mode === 'offline' ? ev.city || 'In person' : 'Online';
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${ev.title}, ${day} ${mon}, ${place}`}
      style={{ flex: 1, marginHorizontal: 5, transform: [{ rotate: `${tilt}deg` }] }}
    >
      <View style={{ borderRadius: 12, overflow: 'hidden', backgroundColor: '#FFFDF7', minHeight: 168 }}>
        <View style={{ backgroundColor: '#C8161D', paddingVertical: 5 }}>
          <ILText role="label" color="#FFFFFF" align="center" style={{ fontSize: 14, lineHeight: 18 }}>
            {mon}
          </ILText>
        </View>
        <View style={{ paddingHorizontal: 8, paddingBottom: 10 }}>
          <ILText
            role="title"
            color={G.ink}
            align="center"
            maxFontSizeMultiplier={1}
            style={{ fontFamily: IL_FONTS.displayBold, fontSize: 40, lineHeight: 52 }}
          >
            {day}
          </ILText>
          <ILText role="label" color={G.ink} align="center" numberOfLines={3} maxFontSizeMultiplier={1.05} style={{ fontSize: 14, lineHeight: 17 }}>
            {ev.title}
          </ILText>
          <ILText role="bodySm" color={G.body} align="center" numberOfLines={1} style={{ marginTop: 4, fontSize: 14, lineHeight: 18 }}>
            {place}
          </ILText>
        </View>
      </View>
    </Pressable>
  );
}
