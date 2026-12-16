import React, { useEffect, useRef, useState } from 'react';
import { Image, View } from 'react-native';
import Svg, { Ellipse } from 'react-native-svg';
import { G } from '../../constants/guestTheme';
import { cutOutSpeaker } from '../../services/speakerCutout';
import { youtubeIdFromUri } from '../../utils/videoSource';
import { cleanYoutubeUrl, plainText } from '../../utils/guestMedia';
import { A, Btn, Field, Row, T } from './adminUi';

const W = 260;
const H = 250;

/**
 * CMS → C-suite talks: the speaker's background is removed by itself, from the YouTube cover as
 * soon as the link is in, or from a photo CX picks. She is shown at the table before it is saved.
 * `draft.cut` holds the new picture until Save uploads it (saveCutout); `draft.cutUrl` is the saved one.
 */
export default function SpeakerCutout({ draft, set, pickFile }) {
  const [state, setState] = useState({ busy: false, error: '' });
  const turn = useRef(0);
  const videoId = youtubeIdFromUri(cleanYoutubeUrl(draft.url));

  const make = async (from) => {
    turn.current += 1;
    const mine = turn.current;
    setState({ busy: true, error: '' });
    set({ cutBusy: true });
    try {
      const cut = await cutOutSpeaker(from);
      if (mine !== turn.current) return;
      set({ cut, cutBusy: false });
      setState({ busy: false, error: '' });
    } catch (e) {
      if (mine !== turn.current) return;
      set({ cutBusy: false });
      setState({ busy: false, error: e?.message || 'The background could not be removed. Try another photo.' });
    }
  };

  // A new link (or a talk saved without a cut-out) is done without asking.
  useEffect(() => {
    turn.current += 1; // a picture still being made for another talk no longer counts
    setState({ busy: false, error: '' });
    if (draft.cut || draft.cutBusy) set({ cut: null, cutBusy: false });
    if (!videoId || draft.cutUrl) return undefined;
    const t = setTimeout(() => make({ videoId }), 500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoId, draft.id]);
  useEffect(() => () => { turn.current += 1; }, []);

  const uri = draft.cut?.uri || draft.cutUrl;
  return (
    <Field label="Speaker at the table" hint="The background is removed by itself. Check her here, then save.">
      <Row gap={16} style={{ alignItems: 'center', flexWrap: 'wrap' }}>
        <View style={{ width: W, height: H, borderRadius: 18, overflow: 'hidden', backgroundColor: G.teal }}>
          {uri ? (
            <Image source={{ uri }} accessibilityLabel="The speaker without background" style={{ position: 'absolute', left: 16, right: 16, top: 12, width: W - 32, height: H - 62, opacity: state.busy ? 0.35 : 1 }} resizeMode="contain" />
          ) : null}
          <View style={{ position: 'absolute', left: 0, bottom: 0 }}>
            <Svg width={W} height={76}>
              <Ellipse cx={W / 2} cy={150} rx={W * 0.98} ry={148} fill="#8E0D13" />
              <Ellipse cx={W / 2} cy={156} rx={W * 0.98} ry={148} fill="#C8161D" />
            </Svg>
          </View>
          <View style={{ position: 'absolute', left: 10, right: 10, bottom: 12 }}>
            <T size={13} weight="semibold" color="#FFFFFF" numberOfLines={2} style={{ textAlign: 'center' }}>
              {[draft.who, draft.role].map(plainText).filter(Boolean).join(', ') || 'Her name'}
            </T>
          </View>
          {state.busy || !uri ? (
            <View style={{ position: 'absolute', left: 20, right: 20, top: 70 }}>
              <T size={13} weight="semibold" color="#FFFFFF" style={{ textAlign: 'center' }}>
                {state.busy ? 'Removing the background…' : 'Paste the YouTube link and she appears here.'}
              </T>
            </View>
          ) : null}
        </View>
        <View style={{ flex: 1, minWidth: 180, gap: 8, alignItems: 'flex-start' }}>
          {state.error ? <T size={13} color={A.danger}>{state.error}</T> : null}
          {state.busy ? <T size={12} color={A.muted}>The first time on a computer takes longer, about 60 MB is downloaded once.</T> : null}
          <Btn label="Use another photo" kind="ghost" small disabled={state.busy} onPress={() => pickFile('image/*', (file) => make({ file }))} />
          {videoId && !state.busy ? <Btn label="Make it again from the YouTube cover" kind="ghost" small onPress={() => make({ videoId })} /> : null}
          <T size={12} color={A.muted}>A clear photo of her alone works best, from the waist up.</T>
        </View>
      </Row>
    </Field>
  );
}
