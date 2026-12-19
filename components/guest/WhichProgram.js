import React, { useState } from 'react';
import { View } from 'react-native';
import Reanimated, { FadeIn, FadeInRight, useReducedMotion } from 'react-native-reanimated';
import { MaterialIcons } from '@expo/vector-icons';
import Pressable from '../il/Press';
import ILText from '../il/ILText';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G } from '../../constants/guestTheme';
import { PROGRAM_LIST } from './ProgramPosters';

/** Each question's answers go from the first step to the last: Masterclass, Leadership Essentials Program, 100 Board Members, C-Suite League. */
const ASK = [
  {
    q: 'Where are you today?',
    a: ['Good at my job, not yet noticed', 'Leading a team, ready for more', 'A senior leader, running a function', 'One step from the top job'],
  },
  {
    q: 'What do you want next?',
    a: ['To find my voice and my worth', 'A promotion, a raise or a comeback', 'A seat on a board', 'The C-suite, and to stay there'],
  },
  {
    q: 'How much time can you give?',
    a: ['Two evenings, to see if it is for me', 'One weekend, then a few hours a week', 'Six months, online', 'A full year'],
  },
];
const WHY = [
  'Two evenings will show you what changes when you stop waiting. Start there.',
  'You have done the work. The Leadership Essentials Program is where you learn to be seen and paid for it.',
  'You already lead. 100 Board Members gets your profile and your pitch ready for a board.',
  'You are close. The C-Suite League gives you the plan, and a closed circle of senior women beside you.',
];

/** What she wants counts double; but never a program she said she has no time for. */
const programFor = ([now, want, time]) => Math.min(Math.round((now + want * 2) / 3), time);

/** Three honest questions, and the program they point to. */
export default function WhichProgram({ onOpen, hasSeat, bare, style }) {
  const reduced = useReducedMotion();
  const [picks, setPicks] = useState([]);
  const step = picks.length;
  const done = step === ASK.length;
  const best = done ? programFor(picks) : 0;
  const f = PROGRAM_LIST[best];
  const firstTime = best > 0 && !hasSeat;

  const pick = (v) => {
    setPicks([...picks, v]);
  };

  return (
    <View style={[{ minHeight: 368 }, bare ? null : { backgroundColor: G.pink, borderRadius: 30, padding: 20, paddingTop: 14 }, style]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44 }}>
        {step ? (
          <Pressable
            onPress={() => setPicks(done ? [] : picks.slice(0, -1))}
            accessibilityRole="button"
            accessibilityLabel={done ? 'Start again' : 'Previous question'}
            style={{ width: 44, height: 44, marginLeft: -10, alignItems: 'center', justifyContent: 'center' }}
          >
            <MaterialIcons name={done ? 'replay' : 'arrow-back'} size={22} color={G.ink} />
          </Pressable>
        ) : null}
        <ILText role="label" color={G.ink} style={{ flex: 1, fontSize: 16, lineHeight: 20 }}>
          {done ? (best ? 'Your program' : 'Your first step') : 'Not sure which one is yours?'}
        </ILText>
        <View accessible accessibilityLabel={done ? 'Finished' : `Question ${step + 1} of 3`} style={{ flexDirection: 'row' }}>
          {ASK.map((a, i) => (
            <View key={a.q} style={{ width: 22, height: 6, borderRadius: 3, marginLeft: 5, backgroundColor: i < step ? '#C8161D' : 'rgba(17,55,68,0.2)' }} />
          ))}
        </View>
      </View>

      <Reanimated.View key={step} entering={reduced || !step ? undefined : done ? FadeIn.duration(400) : FadeInRight.duration(260)}>
        <ILText
          role="title"
          color={G.ink}
          accessibilityRole="header"
          style={{ marginTop: 6, fontFamily: IL_FONTS.displayBold, fontSize: 28, lineHeight: 35, letterSpacing: -0.5 }}
        >
          {done ? f.name : ASK[step].q}
        </ILText>
        {done ? (
          <>
            <ILText role="body" color={G.ink} style={{ marginTop: 10, fontSize: 16, lineHeight: 24 }}>
              {WHY[best]}
            </ILText>
            {firstTime ? (
              <ILText role="body" color={G.ink} style={{ marginTop: 10, fontSize: 16, lineHeight: 22 }}>
                New to Iron Lady? Take the Masterclass first. It is the quickest way to feel the method.
              </ILText>
            ) : null}
            <Cta label={f.cta} onPress={() => onOpen(f.id)} main />
            {firstTime ? <Cta label="See the Masterclass" onPress={() => onOpen('mc')} /> : null}
          </>
        ) : (
          <View style={{ marginTop: 14 }}>
            {ASK[step].a.map((label, v) => (
              <Pressable
                key={label}
                onPress={() => pick(v)}
                accessibilityRole="button"
                style={{
                  minHeight: 54,
                  justifyContent: 'center',
                  borderRadius: 16,
                  backgroundColor: '#FFFDF7',
                  paddingHorizontal: 16,
                  paddingVertical: 10,
                  marginBottom: 8,
                }}
              >
                <ILText role="label" color={G.ink} style={{ fontSize: 16, lineHeight: 21 }}>
                  {label}
                </ILText>
              </Pressable>
            ))}
          </View>
        )}
      </Reanimated.View>
    </View>
  );
}

function Cta({ label, onPress, main }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={{
        marginTop: main ? 20 : 10,
        minHeight: 52,
        borderRadius: 26,
        backgroundColor: main ? '#D3151C' : 'transparent',
        borderWidth: main ? 0 : 1.5,
        borderColor: G.ink,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <ILText role="label" color={main ? '#FFFFFF' : G.ink} style={{ fontSize: 16, lineHeight: 20 }}>
        {label}
      </ILText>
    </Pressable>
  );
}
