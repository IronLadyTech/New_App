import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G } from '../../constants/guestTheme';

/**
 * One question about her at a time, from the bottom of the screen: choose an answer (saved at
 * once) or write it. `ask` is { key, title, hint, options?, long?, max }.
 */
export default function ProfileSheet({ ask, value, onSave, onClose }) {
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');
  useEffect(() => {
    if (ask) setText(value || '');
  }, [ask?.key]);
  if (!ask) return null;
  const save = (v) => {
    onSave(ask.key, String(v).trim());
    onClose();
  };
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable
          onPress={onClose}
          pressFeedback={false}
          accessibilityRole="button"
          accessibilityLabel="Close"
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(7,29,38,0.55)' }}
        />
        <View style={{ maxHeight: '86%', backgroundColor: G.page, borderTopLeftRadius: 28, borderTopRightRadius: 28 }}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingBottom: Math.max(insets.bottom, 16) + 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
              <ILText role="title" color={G.ink} accessibilityRole="header" style={{ flex: 1, fontFamily: IL_FONTS.displayBold, fontSize: 26, lineHeight: 34, letterSpacing: -0.4 }}>
                {ask.title}
              </ILText>
              <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" style={{ width: 44, height: 44, marginTop: -5, marginRight: -8, alignItems: 'center', justifyContent: 'center' }}>
                <MaterialIcons name="close" size={24} color={G.ink} />
              </Pressable>
            </View>
            {ask.options ? (
              <View style={{ marginTop: 12 }}>
                {ask.options.map((o) => {
                  const on = value === o;
                  return (
                    <Pressable
                      key={o}
                      onPress={() => save(o)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: on }}
                      style={{ minHeight: 54, marginBottom: 8, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 16, flexDirection: 'row', alignItems: 'center', backgroundColor: on ? '#C8161D' : '#FFFFFF' }}
                    >
                      <ILText role="label" color={on ? '#FFFFFF' : G.ink} style={{ flex: 1, fontSize: 16, lineHeight: 22 }}>
                        {o}
                      </ILText>
                      {on ? <MaterialIcons name="check" size={20} color="#FFFFFF" /> : null}
                    </Pressable>
                  );
                })}
              </View>
            ) : (
              <>
                <TextInput
                  value={text}
                  onChangeText={setText}
                  placeholder={ask.hint}
                  placeholderTextColor="#6E6A60"
                  autoFocus
                  multiline={Boolean(ask.long)}
                  maxLength={ask.max || 60}
                  returnKeyType={ask.long ? 'default' : 'done'}
                  onSubmitEditing={ask.long ? undefined : () => save(text)}
                  accessibilityLabel={ask.title}
                  style={{
                    marginTop: 14,
                    minHeight: ask.long ? 120 : 56,
                    borderRadius: 16,
                    borderWidth: 1.5,
                    borderColor: G.ink,
                    backgroundColor: '#FFFFFF',
                    paddingHorizontal: 16,
                    paddingVertical: 14,
                    fontFamily: IL_FONTS.semibold,
                    fontSize: 17,
                    lineHeight: Platform.OS === 'ios' && !ask.long ? undefined : 24,
                    color: G.ink,
                    textAlignVertical: ask.long ? 'top' : 'center',
                  }}
                />
                <Pressable
                  onPress={() => save(text)}
                  accessibilityRole="button"
                  style={{ marginTop: 14, minHeight: 54, borderRadius: 27, backgroundColor: '#D3151C', alignItems: 'center', justifyContent: 'center' }}
                >
                  <ILText role="label" color="#FFFFFF" style={{ fontSize: 17, lineHeight: 23 }}>
                    Save
                  </ILText>
                </Pressable>
              </>
            )}
            <ILText role="bodySm" color={G.body} style={{ marginTop: 12, fontSize: 14, lineHeight: 20 }}>
              The Iron Lady team can see this answer, so they can guide you.
            </ILText>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
