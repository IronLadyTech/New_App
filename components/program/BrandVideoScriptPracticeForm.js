import React, { useCallback, useMemo, useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import ILText from '../il/ILText';
import Pressable from '../il/Press';
import { G, af } from '../../constants/guestTheme';
import { OutlineCta, RedCta } from '../../screens/lep/LepBits';
import {
  BRAND_VIDEO_SCRIPT_DEFINITION,
  BRAND_VIDEO_SCRIPT_WIZARD,
  BRAND_VIDEO_TASK_HEADLINE,
  buildBrandVideoScriptPreview,
  groupsForWizardStep,
} from '../../constants/brandVideoScriptTemplate';
import { DELTA_STITCH_BORDER } from '../../constants/deltaTableTemplate';
import { writeBrandVideoDraft } from '../../utils/brandVideoSessionStorage';

const SURFACE_DIM = '#FAF9F2';
const CONTENT_PAD = 16;
const SESSION_KICKER = 'Session 1 — Board Member Image Creation';
const BORDER = DELTA_STITCH_BORDER;

function LiveScriptPreview({ form, duration }) {
  const preview = useMemo(() => buildBrandVideoScriptPreview(form || {}), [form]);
  const snippet = preview.lines.slice(0, 3);

  return (
    <View
      style={{
        marginTop: 12,
        borderRadius: 12,
        backgroundColor: G.dark,
        padding: 14,
        overflow: 'hidden',
      }}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <ILText role="eyebrow" color={G.cta} style={[af, { fontSize: 10 }]}>
          LIVE SCRIPT PREVIEW
        </ILText>
        {duration ? (
          <ILText role="label" color="rgba(255,255,255,0.75)" style={{ fontSize: 11 }}>
            {duration.replace('~', '')}
          </ILText>
        ) : null}
      </View>
      {snippet.length ? (
        snippet.map((line, i) => (
          <ILText key={i} role="bodySm" color="#FFFFFF" style={{ fontSize: 14, lineHeight: 21, marginTop: i ? 6 : 0 }}>
            {line.text}
          </ILText>
        ))
      ) : (
        <ILText role="bodySm" color="rgba(255,255,255,0.65)" style={{ fontSize: 13, lineHeight: 19 }}>
          Hi, I&apos;m… I am a… I support orgs in…
        </ILText>
      )}
    </View>
  );
}

function ScriptField({ field, value, onChange, onFocus }) {
  const single = field.type === 'text';
  return (
    <View style={{ marginTop: 14 }}>
      <ILText role="label" color={G.dark} style={{ fontSize: 13, fontFamily: IL_FONTS.semibold, marginBottom: 6 }}>
        {field.label}
      </ILText>
      <TextInput
        value={value || ''}
        onChangeText={onChange}
        onFocus={onFocus}
        placeholder={field.hint}
        placeholderTextColor="#64748B"
        multiline={!single}
        maxLength={field.maxLength}
        textAlignVertical={single ? 'center' : 'top'}
        style={{
          minHeight: single ? 44 : 88,
          fontFamily: IL_FONTS.regular,
          fontSize: 14,
          lineHeight: 20,
          color: G.ink,
          borderWidth: 1,
          borderColor: BORDER,
          borderRadius: 8,
          paddingHorizontal: 12,
          paddingVertical: 10,
          backgroundColor: '#FAF9F2',
        }}
      />
    </View>
  );
}

export default function BrandVideoScriptPracticeForm({
  taskId,
  form,
  setForm,
  onSubmit,
  onInputFocus,
  syncing = false,
  onBack,
}) {
  const insets = useSafeAreaInsets();
  const [stepIndex, setStepIndex] = useState(0);
  const [draftSavedAt, setDraftSavedAt] = useState(null);

  const steps = BRAND_VIDEO_SCRIPT_WIZARD;
  const activeStep = steps[stepIndex];
  const lastStep = stepIndex >= steps.length - 1;
  const onReview = Boolean(activeStep?.review);

  const groups = useMemo(() => {
    const fields = (BRAND_VIDEO_SCRIPT_DEFINITION.fields || []).filter((f) => !f.legacy);
    const seen = new Set();
    return fields.reduce((acc, field) => {
      const section = field.section || 'Details';
      if (!seen.has(section)) {
        seen.add(section);
        acc.push({
          section,
          fields: fields.filter((f) => (f.section || 'Details') === section),
        });
      }
      return acc;
    }, []);
  }, []);

  const visibleGroups = useMemo(
    () => groupsForWizardStep(groups, activeStep),
    [groups, activeStep]
  );

  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const saveDraft = useCallback(async () => {
    const at = await writeBrandVideoDraft(taskId, form);
    if (at) setDraftSavedAt(at);
  }, [form, taskId]);

  const nextLabel = useMemo(() => {
    if (lastStep) return syncing ? 'Submitting…' : 'Submit video script';
    const n = steps[stepIndex + 1];
    return n?.review ? 'Next: Review & Submit' : `Next: ${n?.title || 'Continue'}`;
  }, [lastStep, stepIndex, steps, syncing]);

  const scriptPreview = useMemo(
    () => (onReview ? buildBrandVideoScriptPreview(form || {}) : null),
    [onReview, form]
  );

  const progressFooter = (
    <View style={{ flexDirection: 'row', gap: 4, marginTop: 10 }}>
      {steps.map((_, i) => (
        <View
          key={steps[i].step}
          style={{
            flex: 1,
            height: 4,
            borderRadius: 999,
            backgroundColor: i <= stepIndex ? G.cta : 'rgba(255,255,255,0.25)',
          }}
        />
      ))}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: SURFACE_DIM }}>
      <View
        style={{
          backgroundColor: G.dark,
          paddingTop: insets.top + 8,
          paddingHorizontal: CONTENT_PAD,
          paddingBottom: 12,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
          {onBack ? (
            <Pressable
              onPress={onBack}
              accessibilityRole="button"
              accessibilityLabel="Back"
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: 'rgba(255,255,255,0.15)',
              }}
            >
              <MaterialIcons name="arrow-back" size={20} color="#FFFFFF" />
            </Pressable>
          ) : null}
          <View style={{ flex: 1, minWidth: 0 }}>
            <ILText role="eyebrow" color={G.cta} style={[af, { fontSize: 10 }]}>
              {SESSION_KICKER}
            </ILText>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
              <ILText
                role="displaySm"
                color="#FFFFFF"
                style={{ fontFamily: IL_FONTS.display, fontSize: 22, lineHeight: 28, flex: 1 }}
              >
                {BRAND_VIDEO_TASK_HEADLINE}
              </ILText>
              <View
                style={{
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  borderRadius: 999,
                  backgroundColor: 'rgba(255,255,255,0.12)',
                  borderWidth: 1,
                  borderColor: 'rgba(255,255,255,0.2)',
                }}
              >
                <ILText role="label" color="#FFFFFF" style={{ fontSize: 11 }}>
                  {stepIndex + 1} / {steps.length}
                </ILText>
              </View>
            </View>
          </View>
        </View>
        {progressFooter}
      </View>

      <ScrollView
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ paddingHorizontal: CONTENT_PAD, paddingTop: 12, paddingBottom: 12 }}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={{
            borderRadius: 12,
            borderWidth: 1,
            borderColor: BORDER,
            backgroundColor: '#F7F6E4',
            padding: 12,
            marginBottom: 12,
          }}
        >
          <ILText role="eyebrow" color={G.cta} style={[af, { fontSize: 10 }]}>
            About this task · Part {stepIndex + 1} of {steps.length}
            {onReview ? ' · Review' : ' · Script only'}
          </ILText>
          <ILText role="bodySm" color={G.dark} style={{ fontSize: 13, lineHeight: 18, marginTop: 6 }}>
            {activeStep?.hint ||
              'Write your personal brand video script below. Complete each part before you record on camera.'}
          </ILText>
        </View>

        {!onReview ? (
          <>
            <LiveScriptPreview form={form} duration={activeStep?.duration} />
            <View
              style={{
                marginTop: 12,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: BORDER,
                backgroundColor: G.white,
                padding: 14,
              }}
            >
              {activeStep?.partTitle ? (
                <ILText
                  role="label"
                  color={G.dark}
                  style={{ fontFamily: IL_FONTS.display, fontSize: 18, lineHeight: 24, marginBottom: 4 }}
                >
                  {activeStep.partTitle}
                </ILText>
              ) : null}
              {visibleGroups.map((group) =>
                group.fields.map((field) => (
                  <ScriptField
                    key={field.key}
                    field={field}
                    value={form[field.key]}
                    onChange={(v) => setField(field.key, v)}
                    onFocus={onInputFocus}
                  />
                ))
              )}
            </View>
            {activeStep?.stepProTip ? (
              <View
                style={{
                  marginTop: 12,
                  flexDirection: 'row',
                  gap: 8,
                  padding: 12,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: BORDER,
                  backgroundColor: '#F5F0E0',
                }}
              >
                <MaterialIcons name="push-pin" size={18} color={G.cta} style={{ marginTop: 2 }} />
                <ILText role="bodySm" color={G.dark} style={{ flex: 1, fontSize: 13, lineHeight: 18 }}>
                  {activeStep.stepProTip}
                </ILText>
              </View>
            ) : null}
          </>
        ) : (
          <View
            style={{
              borderRadius: 12,
              borderWidth: 1,
              borderColor: BORDER,
              backgroundColor: G.white,
              padding: 14,
            }}
          >
            <ILText role="label" color={G.dark} style={{ fontFamily: IL_FONTS.semibold, fontSize: 16 }}>
              Review your script
            </ILText>
            <ILText role="bodySm" color={G.meta} style={{ fontSize: 13, marginTop: 4, marginBottom: 10 }}>
              Read it aloud once. When it sounds like you, submit below.
            </ILText>
            {scriptPreview?.lines?.map((line, i) => (
              <ILText key={i} role="bodySm" color={G.ink} style={{ fontSize: 14, lineHeight: 20, marginTop: 8 }}>
                {line.text}
              </ILText>
            ))}
          </View>
        )}

        {draftSavedAt ? (
          <ILText role="bodySm" color={G.meta} style={{ marginTop: 10, fontSize: 12 }}>
            Draft saved · {new Date(draftSavedAt).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}
          </ILText>
        ) : null}
      </ScrollView>

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'stretch',
          gap: 8,
          paddingTop: 12,
          paddingHorizontal: CONTENT_PAD,
          paddingBottom: Math.max(insets.bottom, 6),
          borderTopWidth: 1,
          borderTopColor: BORDER,
          backgroundColor: G.white,
        }}
      >
        <OutlineCta label="Save Draft" onPress={saveDraft} style={{ alignSelf: 'center' }} />
        {!lastStep ? (
          <RedCta
            label={nextLabel}
            icon="arrow-forward"
            onPress={() => setStepIndex((i) => Math.min(steps.length - 1, i + 1))}
            style={{ flex: 1 }}
          />
        ) : (
          <RedCta
            label={nextLabel}
            icon="check"
            onPress={onSubmit}
            disabled={syncing}
            style={{ flex: 1 }}
          />
        )}
      </View>
    </View>
  );
}