import React from 'react';
import { Modal, Platform, Pressable as RNPressable, View } from 'react-native';
import Reanimated, { SlideInDown, useReducedMotion } from 'react-native-reanimated';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Pressable from './Press';
import ILText from './ILText';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G } from '../../constants/guestTheme';

/** A short question from the bottom of the screen, with clear answers. Back or a tap outside closes it. */
export default function AskSheet({ visible, onClose, icon = 'help-outline', title, body, yes, no, children }) {
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(10,32,40,0.6)' }}>
        <RNPressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" style={{ flex: 1 }} />
        <Reanimated.View
          accessibilityViewIsModal
          entering={reduced || Platform.OS === 'web' ? undefined : SlideInDown.duration(260)}
          style={{
            width: '100%',
            maxWidth: 560,
            alignSelf: 'center',
            backgroundColor: '#FFFDF7',
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
            paddingHorizontal: 22,
            paddingTop: 22,
            paddingBottom: Math.max(insets.bottom, 16) + 8,
          }}
        >
          <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: G.pink, alignItems: 'center', justifyContent: 'center' }}>
            <MaterialIcons name={icon} size={28} color="#D3151C" />
          </View>
          <ILText role="title" color={G.ink} accessibilityRole="header" style={{ marginTop: 14, fontFamily: IL_FONTS.displayBold, fontSize: 25, lineHeight: 33, letterSpacing: -0.4 }}>
            {title}
          </ILText>
          {body ? (
            <ILText role="body" color={G.body} style={{ marginTop: 6, fontSize: 16, lineHeight: 23 }}>
              {body}
            </ILText>
          ) : null}
          {children}
          <Pressable
            onPress={yes.onPress}
            accessibilityRole="button"
            style={{ marginTop: 20, minHeight: 54, borderRadius: 27, paddingHorizontal: 16, backgroundColor: '#D3151C', alignItems: 'center', justifyContent: 'center' }}
          >
            <ILText role="label" color="#FFFFFF" align="center" style={{ fontSize: 16, lineHeight: 21 }}>
              {yes.label}
            </ILText>
          </Pressable>
          {no ? (
            <Pressable
              onPress={no.onPress}
              accessibilityRole="button"
              style={{ marginTop: 8, minHeight: 50, borderRadius: 25, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' }}
            >
              <ILText role="label" color={G.ink} align="center" style={{ fontSize: 16, lineHeight: 21 }}>
                {no.label}
              </ILText>
            </Pressable>
          ) : null}
        </Reanimated.View>
      </View>
    </Modal>
  );
}
