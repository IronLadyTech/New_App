import React from 'react';
import { ScrollView, View, useWindowDimensions } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import ILText from '../il/ILText';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { G } from '../../constants/guestTheme';

/** Facts about each program, from its own page on iamironlady.com (read 12 Dec 2026). */
export const FACTS = {
  mc: {
    you: [
      'You do the big work, but the pay and the credit go elsewhere',
      'You were passed over for a promotion',
      'You lead a business and keep meeting bias',
      'Any industry, any level: starting out or 20 years in',
    ],
  },
  lep: {
    you: [
      'You want to grow faster in your career or business',
      'You face bias, politics or a glass ceiling',
      'You want the confidence to take on much bigger challenges',
      'You want a mentor, and women who are building too',
    ],
    runs: [
      ['15–20', 'women in your group, with one leader as your mentor'],
      ['2 days', 'together, live on Zoom, Saturday and Sunday'],
      ['1.5 hrs', 'a week for four weeks, to practice and review'],
      ['10 min', 'a day of small leadership actions with your buddies'],
      ['1 year', 'of community and mentors after you graduate'],
    ],
    leave: ['Your strengths report', 'Your own skill-building roadmap', 'A stronger profile, resume and brand', 'Your certificate from Iron Lady'],
  },
  '100bm': {
    you: [
      'You have 8 or more years of experience',
      'You want a bigger leadership role in the next 2 to 3 years',
      'You want a real jump in pay, not small increments',
      'You are underestimated, or caught in politics',
      'You are ready to move from doing the work to making the decisions',
    ],
    inside: [
      ['groups', 'A batch of senior women', 'You learn beside women who match your ambition.'],
      ['visibility', 'Career politics, decoded', 'Bias and politics, worked through live.'],
      ['workspace-premium', 'Time with top leaders', 'Sessions with senior members and investors.'],
      ['lock', 'Closed-room sessions', 'A private space for your own high-stakes problem.'],
      ['fitness-center', 'Practice huddles', 'Regular practice, until the skill is yours.'],
    ],
    said: [
      ['I grew more in 3 years than I had in the previous 10.', 'Sushma Patil', 'Principal Consultant, Infosys'],
      ['I took on twice the responsibility, and I handled it with confidence.', 'Anu Kannan', 'VP, Domain Architecture, Deutsche Bank'],
      ['Often the only woman in the room. The program changed that.', 'Harvinder Kaur', 'Founder & CEO, Monaargy Consultancy'],
      ['Zero to ₹30 crore. One state to fourteen. In two years.', 'Minal Bhagat', 'Co-Founder & Director, Ensonic Computech'],
    ],
    entry: [
      ['Apply', 'Tell us your experience and what you want next.'],
      ['We review it', 'On your experience and how ready you are.'],
      ['You hear from us', 'Selected women get a formal confirmation.'],
      ['Take your chair', 'Enroll, and begin with your batch.'],
    ],
  },
  mbw: {
    you: [
      'You want to enter the C-suite in the next 2 to 3 years',
      'You want to reach the ₹1 crore+ salary band',
      'You are a founder with ₹5 lakh+ a month in revenue',
      'You run your own practice, as a doctor or a lawyer does',
    ],
    runs: [
      ['4', 'full weekends in person, one in each quarter'],
      ['Monthly', 'sessions online, to keep learning between them'],
      ['Weekly', 'buddy group, to review your progress'],
      ['1 year', 'in the C-Suite League community, with leaders from many industries'],
    ],
  },
};

function Title({ children, light }) {
  return (
    <ILText role="title" color={light ? '#FFFFFF' : G.ink} accessibilityRole="header" style={{ fontFamily: IL_FONTS.displayBold, fontSize: 28, lineHeight: 35, letterSpacing: -0.5 }}>
      {children}
    </ILText>
  );
}

/** "Is this you?": who the program is for. */
export function ForYou({ id, light, title = 'Is This You?' }) {
  return (
    <View>
      <Title light={light}>{title}</Title>
      <View style={{ marginTop: 12 }}>
        {FACTS[id].you.map((line) => (
          <View key={line} style={{ flexDirection: 'row', paddingVertical: 10 }}>
            <MaterialIcons name="check-circle" size={24} color={light ? G.pink : '#C8161D'} />
            <ILText role="body" color={light ? '#FFFFFF' : G.ink} style={{ flex: 1, marginLeft: 14, fontSize: 16, lineHeight: 24 }}>
              {line}
            </ILText>
          </View>
        ))}
      </View>
    </View>
  );
}

/** How the program runs: each number, and what it means for her week. */
export function HowItRuns({ id, title, light }) {
  const ink = light ? '#FFFFFF' : G.ink;
  return (
    <View>
      <Title light={light}>{title}</Title>
      <View style={{ marginTop: 10 }}>
        {FACTS[id].runs.map(([n, t], i) => (
          <View key={n} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderTopColor: light ? 'rgba(255,255,255,0.18)' : 'rgba(17,55,68,0.14)' }}>
            <ILText role="title" color={light ? G.pink : '#C8161D'} numberOfLines={1} maxFontSizeMultiplier={1.05} style={{ width: 98, fontFamily: IL_FONTS.displayBold, fontSize: 22, lineHeight: 30 }}>
              {n}
            </ILText>
            <ILText role="body" color={ink} style={{ flex: 1, fontSize: 16, lineHeight: 23 }}>
              {t}
            </ILText>
          </View>
        ))}
      </View>
    </View>
  );
}

/** What is in her hands at the end. */
export function YouLeaveWith({ id }) {
  return (
    <View>
      <Title>You Leave With</Title>
      <View style={{ marginTop: 14, flexDirection: 'row', flexWrap: 'wrap', marginRight: -10 }}>
        {FACTS[id].leave.map((t, i) => (
          <View key={t} style={{ width: '50%', paddingRight: 10, paddingBottom: 10 }}>
            <View style={{ flex: 1, minHeight: 112, borderRadius: 22, padding: 16, justifyContent: 'space-between', backgroundColor: i % 3 ? '#FFFDF7' : G.pink }}>
              <MaterialIcons name={['insights', 'map', 'badge', 'workspace-premium'][i]} size={26} color="#C8161D" />
              <ILText role="label" color={G.ink} style={{ marginTop: 14, fontSize: 16, lineHeight: 22 }}>
                {t}
              </ILText>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

/** What happens inside the program. */
export function Inside({ id, title }) {
  return (
    <View>
      <Title>{title}</Title>
      <View style={{ marginTop: 8 }}>
        {FACTS[id].inside.map(([icon, t, d], i) => (
          <View key={t} style={{ flexDirection: 'row', paddingVertical: 14, borderTopWidth: i ? 1 : 0, borderTopColor: G.dash }}>
            <MaterialIcons name={icon} size={26} color="#C8161D" />
            <View style={{ flex: 1, marginLeft: 16 }}>
              <ILText role="label" color={G.ink} style={{ fontSize: 16, lineHeight: 22 }}>
                {t}
              </ILText>
              <ILText role="bodySm" color={G.body} style={{ marginTop: 1, fontSize: 14, lineHeight: 20 }}>
                {d}
              </ILText>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

/** Their own words, one card at a time. */
export function InTheirWords({ id }) {
  const { width } = useWindowDimensions();
  const w = Math.min(width - 72, 400);
  return (
    <View>
      <Title light>In Their Words</Title>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={w + 12} decelerationRate="fast" style={{ marginHorizontal: -20, marginTop: 16 }} contentContainerStyle={{ paddingHorizontal: 20 }}>
        {FACTS[id].said.map(([q, name, role]) => (
          <View key={name} style={{ width: w, marginRight: 12, borderRadius: 26, padding: 22, backgroundColor: '#FFFDF7', justifyContent: 'space-between' }}>
            <ILText role="title" color="#C8161D" style={{ fontFamily: IL_FONTS.displayBold, fontSize: 22, lineHeight: 31 }}>
              “{q}”
            </ILText>
            <View style={{ marginTop: 20 }}>
              <ILText role="label" color={G.ink} style={{ fontSize: 16, lineHeight: 22 }}>
                {name}
              </ILText>
              <ILText role="bodySm" color={G.body} style={{ fontSize: 14, lineHeight: 20 }}>
                {role}
              </ILText>
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

/** How she gets in: real steps, in order. */
export function HowYouGetIn({ id }) {
  return (
    <View>
      <Title>How You Get In</Title>
      <ILText role="bodySm" color={G.body} style={{ marginTop: 6, fontSize: 16, lineHeight: 22 }}>
        Not every woman who applies is selected.
      </ILText>
      <View style={{ marginTop: 12 }}>
        {FACTS[id].entry.map(([t, d], i, all) => (
          <View key={t} style={{ flexDirection: 'row' }}>
            <View style={{ width: 36, alignItems: 'center' }}>
              <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: i === all.length - 1 ? '#C8161D' : G.ink, alignItems: 'center', justifyContent: 'center' }}>
                <ILText role="label" color="#FFFFFF" maxFontSizeMultiplier={1} style={{ fontSize: 16, lineHeight: 21 }}>
                  {i + 1}
                </ILText>
              </View>
              {i < all.length - 1 ? <View style={{ flex: 1, width: 2, backgroundColor: 'rgba(17,55,68,0.2)' }} /> : null}
            </View>
            <View style={{ flex: 1, marginLeft: 14, paddingTop: 6, paddingBottom: 20 }}>
              <ILText role="label" color={G.ink} style={{ fontSize: 16, lineHeight: 22 }}>
                {t}
              </ILText>
              <ILText role="bodySm" color={G.body} style={{ marginTop: 1, fontSize: 14, lineHeight: 20 }}>
                {d}
              </ILText>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

const EVENINGS = [
  ['Evening 1', 'Your big goal', ['Set your goal for the next three months', 'Find the first steps that get you there', 'Meet a woman who reached ₹1 crore+ a year']],
  ['Evening 2', 'Your plan', ['Learn Art of War strategies for real obstacles', 'Map the year ahead', 'Take home a 7-step blueprint']],
];

/** What she does on each of the two evenings. */
export function TwoEvenings() {
  return (
    <View>
      <Title>What Happens Each Evening</Title>
      <ILText role="bodySm" color={G.body} style={{ marginTop: 6, fontSize: 16, lineHeight: 22 }}>
        Both are live, and you take part. You join a WhatsApp group when you book your seat.
      </ILText>
      {EVENINGS.map(([n, t, lines], i) => (
        <View key={n} style={{ marginTop: i ? 10 : 16, borderRadius: 24, padding: 20, backgroundColor: i ? G.pink : '#FFFDF7' }}>
          <ILText role="label" color="#C8161D" style={{ fontSize: 14, lineHeight: 19 }}>
            {n}
          </ILText>
          <ILText role="title" color={G.ink} style={{ marginTop: 2, fontFamily: IL_FONTS.displayBold, fontSize: 22, lineHeight: 30 }}>
            {t}
          </ILText>
          {lines.map((l) => (
            <View key={l} style={{ flexDirection: 'row', marginTop: 9 }}>
              <MaterialIcons name="check" size={20} color="#C8161D" />
              <ILText role="body" color={G.ink} style={{ flex: 1, marginLeft: 10, fontSize: 16, lineHeight: 22 }}>
                {l}
              </ILText>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}
