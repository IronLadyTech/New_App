import React from 'react';
import { View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import { G } from '../../constants/guestTheme';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { SessionCalendarAdd } from '../il/AddToCalendarButton';

const GREEN = '#1B7A4A';

/**
 * Home: her next live session. On the day (or the day before) it is a card with Join; on every
 * other day it is one quiet line that opens the schedule.
 */
export default function SessionToday({ upcoming, big, whenWord, onJoin, onSchedule, style }) {
  if (!big) {
    return (
      <Pressable
        onPress={onSchedule}
        accessibilityRole="button"
        accessibilityLabel={`Next live session: ${upcoming.title}, ${upcoming.when}. See the schedule`}
        style={[{ flexDirection: 'row', alignItems: 'center', minHeight: 48 }, style]}
      >
        <MaterialIcons name="event" size={20} color={G.ink} />
        <View style={{ flex: 1, marginLeft: 12 }}>
          <ILText role="label" color={G.ink} numberOfLines={1} style={{ fontSize: 15, lineHeight: 20 }}>
            {upcoming.title}
          </ILText>
          <ILText role="bodySm" color={G.meta} numberOfLines={1} style={{ marginTop: 1, fontSize: 13, lineHeight: 18 }}>
            {`Next live session, ${upcoming.when}`}
          </ILText>
        </View>
        <MaterialIcons name="chevron-right" size={22} color={G.meta} />
      </Pressable>
    );
  }
  return (
    <View style={[{ backgroundColor: G.white, borderRadius: 22, padding: 18 }, style]}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        {upcoming.live ? <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: GREEN, marginRight: 8 }} /> : null}
        <ILText role="label" color={upcoming.live ? GREEN : G.cta} style={{ fontSize: 14, lineHeight: 19 }}>
          {upcoming.live ? 'Live now' : `Live ${whenWord}`}
        </ILText>
      </View>
      <ILText role="title" color={G.ink} style={{ marginTop: 6, fontFamily: IL_FONTS.display, fontSize: 23, lineHeight: 30 }}>
        {upcoming.title}
      </ILText>
      <ILText role="body" color={G.body} style={{ marginTop: 6, fontSize: 15, lineHeight: 21 }}>
        {upcoming.hours || upcoming.when}
      </ILText>
      {upcoming.joinLink ? (
        <Pressable
          onPress={onJoin}
          accessibilityRole="button"
          style={{ marginTop: 16, minHeight: 50, borderRadius: 25, backgroundColor: upcoming.live ? GREEN : G.dark, alignItems: 'center', justifyContent: 'center' }}
        >
          <ILText role="label" color="#FFFFFF" style={{ fontSize: 16, lineHeight: 21 }}>
            {upcoming.live ? 'Join live on Zoom' : 'Join on Zoom'}
          </ILText>
        </Pressable>
      ) : null}
      {/* Live: adding to the calendar no longer helps. */}
      {upcoming.live ? null : <SessionCalendarAdd url={upcoming.calendarUrl} later={upcoming.later} onFail={onSchedule} />}
    </View>
  );
}
