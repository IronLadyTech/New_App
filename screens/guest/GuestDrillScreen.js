import React, { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, TextInput, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Reanimated, { FadeIn, LinearTransition, useReducedMotion } from 'react-native-reanimated';
import Pressable from '../../components/il/Press';
import ILText from '../../components/il/ILText';
import AskSheet from '../../components/il/AskSheet';
import DrillCoach from '../../components/guest/DrillCoach';
import MasterclassTicket from '../../components/guest/MasterclassTicket';
import { DrillProof } from '../../components/guest/MustTry';
import { GUEST_KINDS } from '../../constants/cms';
import { G } from '../../constants/guestTheme';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { drillGuide, guestMediaList } from '../../utils/guestMedia';
import { GuestBackBar, Page } from './GuestBits';

/** A written answer counts once it says something. */
const written = (step, note) => (note || '').trim().length >= (step.min || 8);
const spoken = (s) => (s < 60 ? `${s} seconds` : `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} sec` : ''}`);

/**
 * A practice drill, one step at a time. Steps to say, hold or keep silent have a clock that ticks
 * them when it runs out; steps to write need an answer. Nothing is finished without being asked.
 */
export default function GuestDrillScreen({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const id = route?.params?.id || 'silence';
  const guide = drillGuide(id);
  const drills = guestMediaList(GUEST_KINDS.DRILL);
  const drill = drills.find((d) => d.id === id) || drills[0];
  const { steps } = guide;

  const [ticked, setTicked] = useState({});
  const [notes, setNotes] = useState({});
  const [picked, setPicked] = useState(null); // a step she opened herself
  const [practised, setPractised] = useState(0); // seconds on the clock
  const [ask, setAsk] = useState(null); // 'claim' | 'finish'
  const [complete, setComplete] = useState(false);
  const scroller = useRef(null);
  const listTop = useRef(0);

  const isDone = (i) => !!ticked[i];
  const doneCount = steps.filter((_, i) => isDone(i)).length;
  const first = steps.findIndex((_, i) => !isDone(i));
  const at = picked ?? first;
  const all = doneCount === steps.length;
  const left = steps.filter((_, i) => !isDone(i));

  const toList = () => scroller.current?.scrollTo?.({ y: Math.max(0, listTop.current - 12), animated: true });
  const finishStep = (i, secs = 0) => {
    setTicked((t) => ({ ...t, [i]: true }));
    setPractised((p) => p + secs);
    setPicked(null);
  };
  const finish = () => {
    setAsk(null);
    setComplete(true);
    scroller.current?.scrollTo?.({ y: 0, animated: false });
  };
  const again = () => {
    setTicked({});
    setNotes({});
    setPicked(null);
    setPractised(0);
    setComplete(false);
  };

  return (
    <Page>
      <StatusBar style="dark" />
      <View style={{ paddingTop: Math.max(insets.top, 8) }}>
        <GuestBackBar title={drill.title} sub={guide.kicker} onBack={() => navigation.goBack()} />
      </View>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          ref={scroller}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: Math.max(insets.bottom, 16) + 24 }}
        >
          {complete ? (
            <Finished
              guide={guide}
              id={drill.id}
              done={doneCount}
              total={steps.length}
              practised={practised}
              onAgain={again}
              onBack={() => navigation.goBack()}
            />
          ) : (
            <>
              <ILText role="body" color={G.ink} style={{ fontFamily: IL_FONTS.displayBold, fontSize: 25, lineHeight: 33, letterSpacing: -0.4 }}>
                {guide.tagline || guide.title.join(' ')}
              </ILText>
              <View accessible accessibilityLabel={`${doneCount} of ${steps.length} steps done`} style={{ flexDirection: 'row', marginTop: 16 }}>
                {steps.map((s, i) => (
                  <View
                    key={s.n}
                    style={{ flex: 1, height: 6, borderRadius: 3, marginLeft: i ? 5 : 0, backgroundColor: isDone(i) ? G.cta : i === at ? G.ink : G.dash }}
                  />
                ))}
              </View>

              <View
                style={{ marginTop: 18 }}
                onLayout={(e) => {
                  listTop.current = e.nativeEvent.layout.y;
                }}
              >
                {steps.map((s, i) => (
                  <Reanimated.View key={s.n} layout={reduced ? undefined : LinearTransition.duration(260)} style={{ marginTop: i ? 10 : 0 }}>
                    {i === at ? (
                      <Reanimated.View entering={reduced ? undefined : FadeIn.duration(260)} style={{ borderRadius: 26, backgroundColor: G.dark, padding: 20 }}>
                        <ILText role="title" color="#FFFFFF" style={{ fontFamily: IL_FONTS.displayBold, fontSize: 25, lineHeight: 33, letterSpacing: -0.4 }}>
                          {s.t}
                        </ILText>
                        {s.say ? (
                          <View style={{ marginTop: 12, borderRadius: 18, borderTopLeftRadius: 4, backgroundColor: '#FFFDF7', paddingHorizontal: 16, paddingVertical: 14 }}>
                            <ILText role="body" color={G.ink} style={{ fontFamily: IL_FONTS.displayBold, fontSize: 18, lineHeight: 27 }}>
                              {s.say}
                            </ILText>
                          </View>
                        ) : null}
                        {s.d ? (
                          <ILText role="body" color="#FFFFFF" style={{ marginTop: 10, fontSize: 16, lineHeight: 23 }}>
                            {s.d}
                          </ILText>
                        ) : null}
                        {s.input ? (
                          <WriteStep step={s} note={notes[i] || ''} onNote={(v) => setNotes((n) => ({ ...n, [i]: v }))} onDone={() => finishStep(i)} />
                        ) : (
                          <DrillCoach key={`${id}-${i}`} step={s} onDone={(secs) => finishStep(i, secs)} onClaim={() => setAsk('claim')} />
                        )}
                      </Reanimated.View>
                    ) : (
                      <Pressable
                        onPress={() => setPicked(i)}
                        accessibilityRole="button"
                        accessibilityLabel={`${s.t}. ${isDone(i) ? 'Done' : 'Not done yet'}. Open`}
                        style={{
                          minHeight: 60,
                          borderRadius: 20,
                          backgroundColor: '#FFFDF7',
                          paddingHorizontal: 14,
                          paddingVertical: 10,
                          flexDirection: 'row',
                          alignItems: 'center',
                        }}
                      >
                        <View
                          style={{
                            width: 34,
                            height: 34,
                            borderRadius: 17,
                            alignItems: 'center',
                            justifyContent: 'center',
                            backgroundColor: isDone(i) ? G.cta : 'transparent',
                            borderWidth: isDone(i) ? 0 : 1.5,
                            borderColor: G.ink,
                          }}
                        >
                          {isDone(i) ? (
                            <MaterialIcons name="check" size={20} color="#FFFFFF" />
                          ) : (
                            <ILText role="label" color={G.ink} maxFontSizeMultiplier={1.05} style={{ fontSize: 14, lineHeight: 19 }}>
                              {i + 1}
                            </ILText>
                          )}
                        </View>
                        <ILText role="label" color={G.ink} style={{ flex: 1, marginLeft: 12, fontSize: 16, lineHeight: 22 }}>
                          {s.t}
                        </ILText>
                        <MaterialIcons name={isDone(i) ? 'replay' : 'expand-more'} size={22} color={G.meta} />
                      </Pressable>
                    )}
                  </Reanimated.View>
                ))}
              </View>

              <Pressable
                onPress={() => (all ? finish() : setAsk('finish'))}
                accessibilityRole="button"
                style={{
                  marginTop: 20,
                  minHeight: 54,
                  borderRadius: 27,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: all ? '#D3151C' : 'transparent',
                  borderWidth: all ? 0 : 1.5,
                  borderColor: G.ink,
                }}
              >
                <ILText role="label" color={all ? '#FFFFFF' : G.ink} style={{ fontSize: 16, lineHeight: 21 }}>
                  {all ? guide.done : `Finish (${doneCount} of ${steps.length} done)`}
                </ILText>
              </Pressable>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      <AskSheet
        visible={ask === 'claim'}
        onClose={() => setAsk(null)}
        icon="record-voice-over"
        title="Did you really do it?"
        body="Reading it is not the same as doing it. It takes a minute or less, and nobody is watching."
        yes={{ label: 'I will do it now', onPress: () => setAsk(null) }}
        no={{
          label: 'Yes, I did it',
          onPress: () => {
            setAsk(null);
            finishStep(at);
          },
        }}
      />
      <AskSheet
        visible={ask === 'finish'}
        onClose={() => setAsk(null)}
        icon="timer"
        title={doneCount ? `You did ${doneCount} of ${steps.length} steps` : 'You have not practised yet'}
        body={
          doneCount
            ? `Still open: ${left.map((s) => s.t).join(', ')}.`
            : `Start with “${steps[0].t}”. The whole drill takes about ${parseInt(drill.meta, 10)} minutes.`
        }
        yes={{
          label: doneCount ? 'Keep practising' : 'Start now',
          onPress: () => {
            setAsk(null);
            setPicked(null);
            toList();
          },
        }}
        no={
          doneCount
            ? { label: doneCount === 1 ? 'Finish with 1 step' : `Finish with ${doneCount} steps`, onPress: finish }
            : {
                label: 'Later',
                onPress: () => {
                  setAsk(null);
                  navigation.goBack();
                },
              }
        }
      />
    </Page>
  );
}

function WriteStep({ step, note, onNote, onDone }) {
  const ready = written(step, note);
  return (
    <>
      <TextInput
        value={note}
        onChangeText={onNote}
        multiline
        textAlignVertical="top"
        placeholder={step.input}
        placeholderTextColor={G.meta}
        accessibilityLabel={step.t}
        style={{
          marginTop: 14,
          minHeight: 120,
          borderRadius: 18,
          backgroundColor: '#FFFDF7',
          paddingHorizontal: 16,
          paddingVertical: 14,
          color: G.ink,
          fontFamily: IL_FONTS.displayBold,
          fontSize: 18,
          lineHeight: 26,
        }}
      />
      <Pressable
        onPress={onDone}
        disabled={!ready}
        accessibilityRole="button"
        accessibilityState={{ disabled: !ready }}
        style={{
          marginTop: 12,
          minHeight: 54,
          borderRadius: 27,
          backgroundColor: ready ? '#D3151C' : 'rgba(255,255,255,0.16)',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <ILText role="label" color="#FFFFFF" style={{ fontSize: 16, lineHeight: 21 }}>
          {ready ? 'That is my answer' : 'Write your answer first'}
        </ILText>
      </Pressable>
    </>
  );
}

function Finished({ guide, id, done, total, practised, onAgain, onBack }) {
  const full = done === total;
  return (
    <>
      <View style={{ borderRadius: 28, backgroundColor: full ? '#C8161D' : G.dark, padding: 24 }}>
        <View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
          <MaterialIcons name={full ? 'check' : 'directions-walk'} size={34} color="#D3151C" />
        </View>
        <ILText
          role="display"
          color="#FFFFFF"
          accessibilityRole="header"
          style={{ marginTop: 18, fontFamily: IL_FONTS.displayBold, fontSize: 31, lineHeight: 40, letterSpacing: -0.6 }}
        >
          {full ? guide.done : 'A good start'}
        </ILText>
        <ILText role="body" color="#FFFFFF" style={{ marginTop: 6, fontSize: 16, lineHeight: 23 }}>
          {practised ? `You practised for ${spoken(practised)}. ` : ''}
          {full ? 'Do it again tomorrow: it gets easier each time.' : `${done} of ${total} steps done. Come back for the rest.`}
        </ILText>
        <View style={{ flexDirection: 'row', marginTop: 20 }}>
          <Pressable
            onPress={onAgain}
            accessibilityRole="button"
            style={{ flex: 1, minHeight: 50, borderRadius: 25, borderWidth: 1.5, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', marginRight: 8 }}
          >
            <ILText role="label" color="#FFFFFF" style={{ fontSize: 16, lineHeight: 21 }}>
              Do it again
            </ILText>
          </Pressable>
          <Pressable onPress={onBack} accessibilityRole="button" style={{ flex: 1, minHeight: 50, borderRadius: 25, backgroundColor: '#FFFDF7', alignItems: 'center', justifyContent: 'center' }}>
            <ILText role="label" color={G.ink} style={{ fontSize: 16, lineHeight: 21 }}>
              Back
            </ILText>
          </Pressable>
        </View>
      </View>
      {String(id).startsWith('cms:') ? null : (
        <View style={{ marginTop: 14, borderRadius: 24, backgroundColor: G.dark, padding: 18 }}>
          <DrillProof id={id} />
        </View>
      )}
      <MasterclassTicket from="drill" title="You just did it alone. Now do it live." style={{ marginTop: 14 }} />
    </>
  );
}
