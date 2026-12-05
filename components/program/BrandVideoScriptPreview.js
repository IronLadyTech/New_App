import React, { useMemo, useState } from 'react';
import { Modal, ScrollView, View } from 'react-native';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import { buildBrandVideoScriptPreview } from '../../constants/brandVideoScriptTemplate';
import { G, af } from '../../constants/guestTheme';
import ILText from '../il/ILText';
import Pressable from '../il/Press';

function PreviewLine({ line }) {
  if (line.kind === 'intro' && line.highlight) {
    const idx = line.text.indexOf(line.highlight);
    if (idx >= 0) {
      const before = line.text.slice(0, idx);
      const after = line.text.slice(idx + line.highlight.length);
      return (
        <ILText role="body" color={G.ink} style={{ fontSize: 15, lineHeight: 22, marginTop: 8 }}>
          {before}
          <ILText role="label" color={G.cta} style={{ fontFamily: IL_FONTS.semibold, fontSize: 15 }}>
            {line.highlight}
          </ILText>
          {after}
        </ILText>
      );
    }
  }
  if (line.title) {
    return (
      <View style={{ marginTop: 10 }}>
        <ILText role="eyebrow" color={G.cta} style={[af, { fontSize: 10 }]}>
          {line.title}
        </ILText>
        <ILText role="bodySm" color={G.ink} style={{ fontSize: 14, lineHeight: 20, marginTop: 4 }}>
          {line.text}
        </ILText>
      </View>
    );
  }
  return (
    <ILText role="bodySm" color={G.ink} style={{ fontSize: 14, lineHeight: 20, marginTop: 8 }}>
      {line.text}
    </ILText>
  );
}

export default function BrandVideoScriptPreview({ form }) {
  const [fullOpen, setFullOpen] = useState(false);
  const preview = useMemo(() => buildBrandVideoScriptPreview(form || {}), [form]);

  return (
    <View
      style={{
        marginBottom: 14,
        padding: 14,
        borderRadius: 16,
        backgroundColor: G.white,
        borderWidth: 1,
        borderColor: G.line,
      }}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <ILText role="label" color={G.ink} style={{ fontFamily: IL_FONTS.semibold, fontSize: 15 }}>
          Your script preview
        </ILText>
        {preview.hasContent ? (
          <Pressable onPress={() => setFullOpen(true)} hitSlop={8}>
            <ILText role="label" color={G.cta} style={{ fontSize: 13 }}>
              View full script
            </ILText>
          </Pressable>
        ) : null}
      </View>

      {preview.hasContent ? (
        <View style={{ marginTop: 4 }}>
          {preview.lines.slice(0, 4).map((line, i) => (
            <PreviewLine key={`${line.kind}-${i}`} line={line} />
          ))}
          {preview.lines.length > 4 ? (
            <ILText role="bodySm" color={G.meta} style={{ fontSize: 12, marginTop: 8 }}>
              + more as you complete key stories and future vision
            </ILText>
          ) : null}
        </View>
      ) : (
        <ILText role="bodySm" color={G.meta} style={{ fontSize: 13, lineHeight: 18, marginTop: 8 }}>
          Start typing above — your on-camera script will appear here line by line.
        </ILText>
      )}

      <View
        style={{
          marginTop: 12,
          padding: 10,
          borderRadius: 12,
          backgroundColor: '#FFF8E8',
          borderWidth: 1,
          borderColor: '#F0E4C8',
        }}
      >
        <ILText role="bodySm" color={G.ink} style={{ fontSize: 12, lineHeight: 17 }}>
          Complete all 3 parts to build your full personal brand story for the video.
        </ILText>
      </View>

      <Modal visible={fullOpen} animationType="slide" onRequestClose={() => setFullOpen(false)}>
        <View style={{ flex: 1, backgroundColor: G.page, paddingTop: 48, paddingHorizontal: 20 }}>
          <ILText role="displaySm" color={G.ink} style={{ fontFamily: IL_FONTS.semibold, marginBottom: 12 }}>
            Full video script
          </ILText>
          <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled">
            {preview.hasContent ? (
              preview.lines.map((line, i) => <PreviewLine key={`full-${i}`} line={line} />)
            ) : (
              <ILText role="body" color={G.meta}>
                Nothing written yet.
              </ILText>
            )}
          </ScrollView>
          <Pressable
            onPress={() => setFullOpen(false)}
            style={{
              marginVertical: 16,
              backgroundColor: G.cta,
              paddingVertical: 14,
              borderRadius: 999,
              alignItems: 'center',
            }}
          >
            <ILText role="label" color="#FFFFFF" style={{ fontSize: 15 }}>
              Close
            </ILText>
          </Pressable>
        </View>
      </Modal>
    </View>
  );
}