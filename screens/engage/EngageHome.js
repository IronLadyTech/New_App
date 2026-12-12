import React, { useMemo, useState } from 'react';
import CalendarIconButton from '../../components/il/CalendarIconButton';
import { Linking, View } from 'react-native';
import Pressable from '../../components/il/Press';
import OneByOneRail from '../../components/il/OneByOneRail';
import { MaterialIcons } from '@expo/vector-icons';
import { IL_BRAND, IL_SPACE } from '../../constants/ironLadyBrand';
import ILText from '../../components/il/ILText';
import { useProgramNav } from '../../context/ProgramNavContext';
import { DateBadge, PeopleRow, ProgramPage, SoftCard } from '../program/ProgramKit';
import { CoverThumb } from '../lep/LepBits';
import { ARMY_STORIES, PODCASTS } from '../lep/lepData';
import { GUEST_KINDS } from '../../constants/cms';
import { useGuestMedia } from '../../hooks/useGuestCms';
import { useLepNav } from '../lep/useLepNav';
import { LEP_COHORT_SOCIAL } from '../../constants/lepCohortCopy';
import { useArmyEventCalendar } from '../../hooks/useArmyEventCalendar';
import { armyEventCalendarUrl, armyEventModeLabel } from '../../utils/armyEventCalendar';
import { openInTab } from '../../utils/tabReturn';

const CIRCLES = ['YUKTI', 'DISHA', 'UDAAN', 'Visibility Platform'];
const INDUSTRIES = ['Finance', 'Technology', 'Marketing'];

function RedButton({ label, icon, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={{
        marginTop: 14,
        backgroundColor: IL_BRAND.red,
        borderRadius: 999,
        minHeight: 48,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {icon ? <MaterialIcons name={icon} size={18} color="#FFFFFF" style={{ marginRight: 8 }} /> : null}
      <ILText role="label" color="#FFFFFF">
        {label}
      </ILText>
    </Pressable>
  );
}

function ArmyStories({ onWatch }) {
  return (
    <OneByOneRail
      items={ARMY_STORIES}
      keyOf={(story) => story.title}
      inset={IL_SPACE.page}
      style={{ marginTop: 12 }}
      renderItem={(story, { width }) => (
          <Pressable
            onPress={() => onWatch?.({ assetKey: story.assetKey, title: story.title, sub: story.meta })}
          >
            <View style={{ height: Math.round((width * 9) / 16), borderRadius: 16, overflow: 'hidden' }}>
              <CoverThumb source={story.img} height={Math.round((width * 9) / 16)} radius={16} play time={story.time} />
            </View>
            <ILText
              role="label"
              style={{ marginTop: 8, fontSize: 13, lineHeight: 18, height: 36 }}
              numberOfLines={2}
            >
              {story.title}
            </ILText>
            <ILText role="bodySm" color={IL_BRAND.muted} style={{ height: 16 }} numberOfLines={1}>
              {story.meta}
            </ILText>
          </Pressable>
      )}
    />
  );
}

function CsuiteVideos({ onWatch }) {
  const talks = useGuestMedia(GUEST_KINDS.CSUITE);
  return (
    <>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 22 }}>
        <ILText role="title">The C-suite experience</ILText>
        <ILText role="bodySm" color={IL_BRAND.muted}>
          {talks.length} videos
        </ILText>
      </View>
      <ILText role="bodySm" color={IL_BRAND.muted} style={{ marginTop: 4 }}>
        Learn from women at the top table
      </ILText>
      <OneByOneRail
        items={talks}
        keyOf={(c) => c.title}
        inset={IL_SPACE.page}
        style={{ marginTop: 12 }}
        renderItem={(c, { width }) => (
            <Pressable
              onPress={() => onWatch?.({ assetKey: c.assetKey, title: c.title, sub: c.who })}
            >
              <View style={{ height: Math.round((width * 9) / 16), borderRadius: 16, overflow: 'hidden' }}>
                <CoverThumb source={c.img} height={Math.round((width * 9) / 16)} radius={16} play />
                <View
                  style={{
                    position: 'absolute',
                    top: 10,
                    left: 10,
                    backgroundColor: IL_BRAND.red,
                    borderRadius: 999,
                    paddingHorizontal: 8,
                    paddingVertical: 2,
                  }}
                >
                  <ILText role="eyebrow" color="#FFFFFF" style={{ fontSize: 9 }}>
                    C-suite
                  </ILText>
                </View>
              </View>
              <ILText
                role="label"
                style={{ marginTop: 8, fontSize: 13, lineHeight: 18, height: 36 }}
                numberOfLines={2}
              >
                {c.title}
              </ILText>
              <ILText role="bodySm" color={IL_BRAND.muted} style={{ height: 16 }} numberOfLines={1}>
                {c.who}
              </ILText>
            </Pressable>
        )}
      />
    </>
  );
}

function EnrolledEngage({ navigation, onWatch }) {
  const [industry, setIndustry] = useState(null);
  const { featured, nextOffline, highlights } = useArmyEventCalendar();
  const chapter = nextOffline;
  // The featured card is often the next spotlight itself: never show the same event twice.
  const spotlight = highlights.filter((ev) => ev.id !== featured?.id).slice(0, 2);

  const addCal = (event) => {
    const url = armyEventCalendarUrl(event);
    if (url) Linking.openURL(url).catch(() => {});
  };

  return (
    <>
      <View
        style={{
          marginTop: 8,
          backgroundColor: IL_BRAND.cardDark,
          borderRadius: 22,
          padding: 16,
        }}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <ILText role="eyebrow" color={IL_BRAND.redSoft} style={{ fontSize: 10 }}>
            Iron Lady
          </ILText>
          <View
            style={{
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.28)',
              borderRadius: 999,
              paddingHorizontal: 10,
              paddingVertical: 4,
            }}
          >
            <ILText role="bodySm" color="#FFFFFF" style={{ fontSize: 11 }}>
              Member till Sep 2027
            </ILText>
          </View>
        </View>
        <ILText role="displaySm" color="#FFFFFF" style={{ marginTop: 8 }}>
          Your Iron Lady Army
        </ILText>
      </View>

      {featured ? (
        <SoftCard
          style={
            featured.highlight
              ? { borderWidth: 1.5, borderColor: IL_BRAND.red, backgroundColor: '#FDECEC' }
              : undefined
          }
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <ILText role="eyebrow" color={IL_BRAND.red} style={{ fontSize: 10 }} numberOfLines={1}>
              {featured.eyebrow}
            </ILText>
            {armyEventModeLabel(featured) ? (
              <ILText role="bodySm" color={IL_BRAND.muted}>
                {armyEventModeLabel(featured)}
              </ILText>
            ) : null}
          </View>
          <ILText role="title" style={{ marginTop: 8 }}>
            {featured.title}
          </ILText>
          <ILText role="bodySm" color={IL_BRAND.muted} style={{ marginTop: 6 }}>
            {featured.whenLabel}
          </ILText>
          {featured.mode === 'online' && !featured.highlight ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 12 }}>
              {CIRCLES.map((label) => (
                <View
                  key={label}
                  style={{
                    marginRight: 8,
                    marginBottom: 8,
                    borderRadius: 999,
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    backgroundColor: '#F3EFE8',
                  }}
                >
                  <ILText role="label" style={{ fontSize: 12 }}>
                    {label}
                  </ILText>
                </View>
              ))}
            </View>
          ) : null}
          <RedButton icon="event" label="Add to calendar" onPress={() => addCal(featured)} />
        </SoftCard>
      ) : null}

      {spotlight.map((ev) => (
        <SoftCard
          key={ev.id}
          style={{ borderWidth: 1.5, borderColor: IL_BRAND.red, backgroundColor: '#FDECEC' }}
        >
          <ILText role="eyebrow" color={IL_BRAND.red} style={{ fontSize: 10 }}>
            SPOTLIGHT
          </ILText>
          <ILText role="title" style={{ marginTop: 8 }}>
            {ev.title}
          </ILText>
          <ILText role="bodySm" color={IL_BRAND.muted} style={{ marginTop: 6 }}>
            {ev.whenLabel}
          </ILText>
          <RedButton icon="event" label="Add to calendar" onPress={() => addCal(ev)} />
        </SoftCard>
      ))}

      <SoftCard>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={{ flex: 1, paddingRight: 8 }}>
            <ILText role="label">{LEP_COHORT_SOCIAL.title}</ILText>
            <ILText role="bodySm" color={IL_BRAND.muted}>
              {LEP_COHORT_SOCIAL.sub}
            </ILText>
          </View>
          <Pressable
            onPress={() => navigation.getParent()?.navigate('MyProgram')}
            accessibilityRole="button"
          >
            <ILText role="label" color={IL_BRAND.red} style={{ fontSize: 13 }}>
              See batchmates
            </ILText>
          </Pressable>
        </View>
        <PeopleRow onLight />
      </SoftCard>

      {chapter ? (
        <SoftCard>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <MaterialIcons name="place" size={18} color={IL_BRAND.red} />
            <View style={{ flex: 1, marginLeft: 10 }}>
              <ILText role="label">{chapter.city ? `${chapter.city} Chapter` : 'Chapter meetup'}</ILText>
              <ILText role="bodySm" color={IL_BRAND.muted} numberOfLines={2}>
                {chapter.title} · {chapter.whenLabel}
              </ILText>
            </View>
            <CalendarIconButton event={chapter} color={IL_BRAND.red} />
          </View>
        </SoftCard>
      ) : null}

      <ILText role="title" style={{ marginTop: 22 }}>
        Stories from the Army
      </ILText>
      <ArmyStories onWatch={onWatch} />

      <CsuiteVideos onWatch={onWatch} />

      <SoftCard>
        <ILText role="eyebrow" color={IL_BRAND.red} style={{ fontSize: 10 }}>
          IL Guide’s Whisper · Executive Mentor
        </ILText>
        <ILText role="title" style={{ marginTop: 8 }}>
          Want to meet women from your industry?
        </ILText>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 12 }}>
          {INDUSTRIES.map((item) => {
            const on = industry === item;
            return (
              <Pressable
                key={item}
                onPress={() => setIndustry(item)}
                accessibilityRole="button"
                style={{
                  marginRight: 8,
                  marginBottom: 8,
                  borderRadius: 999,
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  backgroundColor: on ? IL_BRAND.forest : '#F3EFE8',
                }}
              >
                <ILText role="label" color={on ? '#FFFFFF' : IL_BRAND.ink} style={{ fontSize: 13 }}>
                  {item}
                </ILText>
              </Pressable>
            );
          })}
          <Pressable
            onPress={() => setIndustry(null)}
            accessibilityRole="button"
            style={{
              marginRight: 8,
              marginBottom: 8,
              borderRadius: 999,
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderWidth: 1,
              borderColor: IL_BRAND.line,
            }}
          >
            <ILText role="label" color={IL_BRAND.muted} style={{ fontSize: 13 }}>
              Not now
            </ILText>
          </Pressable>
        </View>
      </SoftCard>
    </>
  );
}

function Episode({ ep, onPress, width = 200 }) {
  const thumbH = Math.round((width * 9) / 16);
  return (
    <Pressable onPress={onPress}>
      <View style={{ height: thumbH, borderRadius: 16, overflow: 'hidden' }}>
        <CoverThumb source={ep.img} height={thumbH} radius={16} play />
        <View
          style={{
            position: 'absolute',
            top: 10,
            left: 10,
            backgroundColor: IL_BRAND.red,
            borderRadius: 999,
            paddingHorizontal: 8,
            paddingVertical: 2,
          }}
        >
          <ILText role="eyebrow" color="#FFFFFF" style={{ fontSize: 9 }}>
            Free
          </ILText>
        </View>
      </View>
      <ILText role="label" style={{ marginTop: 8, fontSize: 13, lineHeight: 18, height: 36 }} numberOfLines={2}>
        {ep.title}
      </ILText>
      <ILText role="bodySm" color={IL_BRAND.muted} style={{ height: 16 }} numberOfLines={1}>
        {ep.who} · {ep.meta}
      </ILText>
    </Pressable>
  );
}

function RegisteredEventsList() {
  const { upcoming, highlights } = useArmyEventCalendar();
  const rows = useMemo(() => {
    const hi = highlights.slice(0, 2);
    const hiIds = new Set(hi.map((h) => h.id));
    const rest = upcoming.filter((e) => !hiIds.has(e.id)).slice(0, 6 - hi.length);
    return [...hi, ...rest];
  }, [upcoming, highlights]);
  if (!rows.length) {
    return (
      <SoftCard>
        <ILText role="bodySm" color={IL_BRAND.muted}>
          Upcoming Army events load from the Iron Lady calendar.
        </ILText>
      </SoftCard>
    );
  }
  return (
    <SoftCard>
      {rows.map((ev, i) => {
        const day = String(Number(ev.dateIso.slice(8, 10)));
        const mon = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'][
          Number(ev.dateIso.slice(5, 7)) - 1
        ];
        const hi = Boolean(ev.highlight);
        return (
          <View key={ev.id}>
            {i > 0 ? <View style={{ height: 10 }} /> : null}
            <Pressable
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 6,
                paddingHorizontal: hi ? 8 : 0,
                borderRadius: hi ? 12 : 0,
                backgroundColor: hi ? '#FDECEC' : 'transparent',
              }}
              onPress={() => {
                const url = armyEventCalendarUrl(ev);
                if (url) Linking.openURL(url).catch(() => {});
              }}
            >
              <DateBadge month={hi ? '★' : mon} day={day} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                {hi ? (
                  <ILText role="eyebrow" color={IL_BRAND.red} style={{ fontSize: 9, marginBottom: 2 }}>
                    SPOTLIGHT
                  </ILText>
                ) : null}
                <ILText role="label" numberOfLines={2}>
                  {ev.title}
                </ILText>
                <ILText role="bodySm" color={IL_BRAND.muted} numberOfLines={1}>
                  {ev.meta}
                </ILText>
              </View>
              <CalendarIconButton event={ev} color={IL_BRAND.red} />
            </Pressable>
          </View>
        );
      })}
    </SoftCard>
  );
}

function RegisteredEngage({ navigation, onWatch }) {
  const episodes = useGuestMedia(GUEST_KINDS.PODCAST, PODCASTS);
  return (
    <>
      <View style={{ marginTop: 8 }}>
        <ILText role="displaySm">The Iron Lady Army</ILText>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
          <View style={{ backgroundColor: '#FDECEC', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}>
            <ILText role="eyebrow" color={IL_BRAND.red} style={{ fontSize: 10 }}>
              Registered
            </ILText>
          </View>
          <ILText role="bodySm" color={IL_BRAND.muted} style={{ marginLeft: 8 }}>
            Open to every member
          </ILText>
        </View>
      </View>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 22 }}>
        <ILText role="title">Iron Lady Speaks</ILText>
        <ILText role="label" color={IL_BRAND.red} style={{ fontSize: 13 }}>
          All episodes
        </ILText>
      </View>
      <OneByOneRail
        items={episodes}
        keyOf={(ep) => ep.title}
        inset={IL_SPACE.page}
        style={{ marginTop: 12 }}
        renderItem={(ep, { width }) => (
          <Episode
            ep={ep}
            width={width}
            onPress={() => onWatch?.({ assetKey: ep.assetKey, title: ep.title, sub: ep.who })}
          />
        )}
      />

      <ILText role="title" style={{ marginTop: 22 }}>
        Events
      </ILText>
      <RegisteredEventsList />

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 22 }}>
        <ILText role="title">Stories from the Army</ILText>
        <ILText role="eyebrow" color={IL_BRAND.red} style={{ fontSize: 10 }}>
          Free access
        </ILText>
      </View>
      <ArmyStories onWatch={onWatch} />

      <ILText role="eyebrow" color={IL_BRAND.dim} style={{ fontSize: 10, marginTop: 22 }}>
        In-program circles · enrolled members only
      </ILText>
      <SoftCard style={{ opacity: 0.7 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8 }}>
          <MaterialIcons name="lock" size={18} color={IL_BRAND.dim} />
          <View style={{ marginLeft: 10 }}>
            <ILText role="label">Thursday Community Circle</ILText>
            <ILText role="bodySm" color={IL_BRAND.muted}>
              Closed-door triads
            </ILText>
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8 }}>
          <MaterialIcons name="lock" size={18} color={IL_BRAND.dim} />
          <View style={{ marginLeft: 10 }}>
            <ILText role="label">Your batch group</ILText>
            <ILText role="bodySm" color={IL_BRAND.muted}>
              Private cohort circle
            </ILText>
          </View>
        </View>
        <ILText role="bodySm" color={IL_BRAND.muted} style={{ marginTop: 8 }}>
          Batches and live breakout circles stay locked.
        </ILText>
        <RedButton
          label="Opens when your enrollment is complete"
          onPress={() =>
            openInTab(navigation, 'Profile', 'PaymentEnrollment')
          }
        />
      </SoftCard>
    </>
  );
}

export default function EngageHome({ navigation }) {
  const { stage } = useProgramNav();
  const nav = useLepNav();
  const onWatch = (params) => nav.goWatch(params);
  return (
    <ProgramPage>
      {stage === 'registered' ? (
        <RegisteredEngage navigation={navigation} onWatch={onWatch} />
      ) : (
        <EnrolledEngage navigation={navigation} onWatch={onWatch} />
      )}
    </ProgramPage>
  );
}
