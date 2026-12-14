import React from 'react';
import { View } from 'react-native';
import ILText from '../il/ILText';
import { G } from '../../constants/guestTheme';

/**
 * The four Thursday community tracks. A name alone (YUKTI, DISHA…) told a participant nothing,
 * so each one says who it is for.
 */
export const COMMUNITY_TRACKS = [
  { name: 'Yukti', who: 'For women who want a promotion, a salary hike or a new role.', color: G.cta },
  { name: 'Disha', who: 'For women looking for a job.', color: G.dark },
  { name: 'Udaan', who: 'For entrepreneurs and women running their own business.', color: '#C99A2E' },
  {
    name: 'Visibility Platform',
    who: 'Share your thoughts and speak in the session, in front of the community.',
    color: G.tealMid || G.dark,
  },
];

const byName = (name) => {
  const key = String(name || '').trim().toLowerCase();
  return COMMUNITY_TRACKS.find((t) => t.name.toLowerCase() === key);
};

/** names: optional list from the batch CMS; tracks we know get their line, others show the name. */
export default function CommunityTracks({ names, style }) {
  const rows = names?.length
    ? names.map((n) => byName(n) || { name: String(n), who: '', color: G.meta })
    : COMMUNITY_TRACKS;
  return (
    <View style={style}>
      {rows.map((t, i) => (
        <View
          key={t.name}
          accessible
          accessibilityLabel={t.who ? `${t.name}. ${t.who}` : t.name}
          style={{
            flexDirection: 'row',
            paddingVertical: 10,
            borderTopWidth: i ? 1 : 0,
            borderTopColor: G.line,
          }}
        >
          <View style={{ width: 4, borderRadius: 2, backgroundColor: t.color, marginRight: 12 }} />
          <View style={{ flex: 1 }}>
            <ILText role="label" color={G.ink} style={{ fontSize: 16, lineHeight: 21 }}>
              {t.name}
            </ILText>
            {t.who ? (
              <ILText role="bodySm" color={G.meta} style={{ marginTop: 2, fontSize: 14, lineHeight: 20 }}>
                {t.who}
              </ILText>
            ) : null}
          </View>
        </View>
      ))}
    </View>
  );
}
