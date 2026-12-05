import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import ILText from '../il/ILText';
import { G, af } from '../../constants/guestTheme';
import Pressable from '../il/Press';
import { Field } from './FormBits';
import {
  buildBrandVideoScriptPreview,
  groupsForWizardStep,
} from '../../constants/brandVideoScriptTemplate';
import BrandVideoScriptPreview from './BrandVideoScriptPreview';

const SECTION_TINTS = [G.mutedFill, G.pink, '#E3EEF0', '#F5F0E8'];

function SectionCard({ title, hint, tint, children, index }) {
  return (
    <View
      style={{
        marginTop: index ? 14 : 0,
        borderRadius: 16,
        backgroundColor: tint || SECTION_TINTS[index % SECTION_TINTS.length],
        padding: 14,
      }}
    >
      {title ? (
        <ILText
          role="label"
          color={G.ink}
          style={{ fontFamily: IL_FONTS.semibold, fontSize: 15, marginBottom: hint ? 4 : 8 }}
        >
          {title}
        </ILText>
      ) : null}
      {hint ? (
        <ILText role="bodySm" color={G.meta} style={{ fontSize: 13, lineHeight: 18, marginBottom: 8 }}>
          {hint}
        </ILText>
      ) : null}
      {children}
    </View>
  );
}

function ChoicePick({ options, value, onChange }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 }}>
      {options.map((opt) => {
        const on = value === opt;
        return (
          <Pressable
            key={opt}
            onPress={() => onChange(opt)}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 999,
              backgroundColor: on ? G.dark : G.white,
              borderWidth: on ? 0 : 1,
              borderColor: G.line,
              marginRight: 8,
              marginBottom: 8,
            }}
          >
            <ILText role="label" color={on ? '#FFFFFF' : G.meta} style={{ fontSize: 12 }}>
              {opt}
            </ILText>
          </Pressable>
        );
      })}
    </View>
  );
}

function TableField({ field, rows, onChange }) {
  const printed = field.rowLabels?.length;
  const rowName = (row, i) =>
    printed
      ? row[field.rowLabelKey || 'label'] || field.rowLabels[i]
      : `${field.rowNoun || 'Row'} ${i + 1}`;

  const update = (rowIndex, key, value) =>
    onChange(rows.map((row, i) => (i === rowIndex ? { ...row, [key]: value } : row)));

  const totals =
    field.totals && field.columns?.some((c) => c.type === 'choice')
      ? field.columns
          .filter((c) => c.type === 'choice')
          .flatMap((col) =>
            (col.options || []).map((opt) => ({
              label: opt,
              count: rows.filter((r) => r[col.key] === opt).length,
            }))
          )
      : null;

  return (
    <View style={{ marginTop: 12 }}>
      {field.label ? (
        <ILText role="label" color={G.ink} style={{ fontSize: 14, marginBottom: 4 }}>
          {field.label}
        </ILText>
      ) : null}
      {field.hint ? (
        <ILText role="bodySm" color={G.meta} style={{ fontSize: 13, lineHeight: 18, marginBottom: 8 }}>
          {field.hint}
        </ILText>
      ) : null}
      {rows.map((row, rowIndex) => (
        <View
          key={`${field.key}-${rowIndex}`}
          style={{
            marginTop: 10,
            padding: 12,
            borderRadius: 14,
            backgroundColor: G.white,
            borderWidth: 1,
            borderColor: G.line,
          }}
        >
          <ILText role="eyebrow" color={G.cta} style={[af, { fontSize: 10 }]}>
            {rowName(row, rowIndex)}
          </ILText>
          {field.columns.map((col) =>
            col.type === 'choice' ? (
              <View key={col.key} style={{ marginTop: 10 }}>
                <ILText role="bodySm" color={G.meta} style={{ fontSize: 12 }}>
                  {col.label}
                </ILText>
                <ChoicePick
                  options={col.options}
                  value={row[col.key] || ''}
                  onChange={(v) => update(rowIndex, col.key, v)}
                />
              </View>
            ) : (
              <Field
                key={col.key}
                label={col.label}
                value={row[col.key] || ''}
                onChangeText={(v) => update(rowIndex, col.key, v)}
                minHeight={52}
              />
            )
          )}
        </View>
      ))}
      {totals ? (
        <ILText role="bodySm" color={G.body} style={{ marginTop: 12, fontSize: 13 }}>
          Total — {totals.map((t) => `${t.label}: ${t.count}`).join(' · ')}
        </ILText>
      ) : null}
    </View>
  );
}

function FormWizardStepper({ steps, activeIndex }) {
  return (
    <View style={{ flexDirection: 'row', marginBottom: 14, gap: 6 }}>
      {steps.map((step, i) => {
        const on = i === activeIndex;
        const done = i < activeIndex;
        return (
          <View key={step.step} style={{ flex: 1, alignItems: 'center' }}>
            <View
              style={{
                width: 28,
                height: 28,
                borderRadius: 14,
                backgroundColor: on ? G.cta : done ? G.dark : G.line,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ILText role="label" color={on || done ? '#FFFFFF' : G.meta} style={{ fontSize: 12 }}>
                {step.step}
              </ILText>
            </View>
            <ILText
              role="bodySm"
              color={on ? G.ink : G.meta}
              style={{ fontSize: 10, textAlign: 'center', marginTop: 4 }}
              numberOfLines={2}
            >
              {step.title}
            </ILText>
          </View>
        );
      })}
    </View>
  );
}

export default function GenericLepForm({ definition, form, setForm }) {
  const wizardSteps = definition.wizardSteps;
  const [wizardIndex, setWizardIndex] = useState(0);

  const groups = useMemo(() => {
    const fields = (definition.fields || []).filter((f) => !f.legacy);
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
  }, [definition.fields]);

  const visibleGroups = useMemo(() => {
    if (!wizardSteps?.length) return groups;
    return groupsForWizardStep(groups, wizardSteps[wizardIndex]);
  }, [groups, wizardSteps, wizardIndex]);

  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
  const activeWizard = wizardSteps?.[wizardIndex];
  const lastWizard = wizardSteps?.length ? wizardIndex >= wizardSteps.length - 1 : true;
  const onReviewStep = Boolean(activeWizard?.review);
  const scriptPreview = useMemo(
    () => (onReviewStep ? buildBrandVideoScriptPreview(form || {}) : null),
    [onReviewStep, form]
  );

  return (
    <View style={{ marginTop: 18 }}>
      {definition.taskHeadline ? (
        <View style={{ marginBottom: 12 }}>
          <ILText role="displaySm" color={G.ink} style={{ fontFamily: IL_FONTS.semibold, fontSize: 20 }}>
            {definition.taskHeadline}
          </ILText>
          {definition.taskSubtitle ? (
            <ILText role="bodySm" color={G.meta} style={{ fontSize: 13, lineHeight: 18, marginTop: 4 }}>
              {definition.taskSubtitle}
            </ILText>
          ) : null}
        </View>
      ) : null}
      {definition.sheetTitle ? (
        <ILText role="eyebrow" color={G.cta} style={[af, { fontSize: 10, marginBottom: 6 }]}>
          {definition.sheetTitle}
        </ILText>
      ) : null}
      {definition.sheetHint ? (
        <ILText role="bodySm" color={G.meta} style={{ fontSize: 13, lineHeight: 18, marginBottom: 8 }}>
          {definition.sheetHint}
        </ILText>
      ) : null}
      {wizardSteps?.length ? (
        <>
          <FormWizardStepper steps={wizardSteps} activeIndex={wizardIndex} />
          {activeWizard?.hint ? (
            <ILText role="bodySm" color={G.meta} style={{ fontSize: 13, lineHeight: 18, marginBottom: 10 }}>
              {activeWizard.hint}
            </ILText>
          ) : null}
        </>
      ) : null}
      {definition.scriptPreview && !onReviewStep ? <BrandVideoScriptPreview form={form} /> : null}
      {onReviewStep && scriptPreview ? (
        <View
          style={{
            marginTop: 8,
            padding: 14,
            borderRadius: 14,
            backgroundColor: G.mutedFill,
            borderWidth: 1,
            borderColor: G.line,
          }}
        >
          <ILText role="label" color={G.ink} style={{ fontFamily: IL_FONTS.semibold, fontSize: 16 }}>
            Review your script
          </ILText>
          <ILText role="bodySm" color={G.meta} style={{ fontSize: 13, marginTop: 4, marginBottom: 10 }}>
            Read it aloud once. When it sounds like you, submit below.
          </ILText>
          {scriptPreview.lines.map((line, i) => (
            <ILText key={i} role="bodySm" color={G.ink} style={{ fontSize: 14, lineHeight: 20, marginTop: 8 }}>
              {line.text}
            </ILText>
          ))}
        </View>
      ) : null}
      {activeWizard?.partTitle && !onReviewStep ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'flex-start',
            gap: 10,
            marginBottom: 10,
            padding: 12,
            borderRadius: 14,
            backgroundColor: G.white,
            borderWidth: 1,
            borderColor: G.line,
          }}
        >
          <View
            style={{
              width: 32,
              height: 32,
              borderRadius: 16,
              backgroundColor: G.cta,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ILText role="label" color="#FFFFFF" style={{ fontSize: 14 }}>
              {String(activeWizard.step)}
            </ILText>
          </View>
          <View style={{ flex: 1 }}>
            <ILText role="label" color={G.ink} style={{ fontFamily: IL_FONTS.semibold, fontSize: 15 }}>
              {activeWizard.partTitle}
            </ILText>
            {activeWizard.duration ? (
              <ILText role="bodySm" color={G.meta} style={{ fontSize: 11, marginTop: 4 }}>
                {activeWizard.duration}
              </ILText>
            ) : null}
          </View>
        </View>
      ) : null}
      {!onReviewStep
        ? visibleGroups.map((group, gi) => (
        <SectionCard
          key={group.section}
          title={wizardSteps?.length ? group.section : group.section}
          index={gi}
        >
          {group.fields.map((field) => {
            if (field.type === 'table') {
              return (
                <TableField
                  key={field.key}
                  field={field}
                  rows={form[field.key] || []}
                  onChange={(rows) => setField(field.key, rows)}
                />
              );
            }
            if (field.type === 'radio') {
              return (
                <View key={field.key} style={{ marginTop: 12 }}>
                  <ILText role="label" color={G.ink} style={{ fontSize: 14 }}>
                    {field.label}
                  </ILText>
                  <ChoicePick
                    options={field.options || []}
                    value={form[field.key] || ''}
                    onChange={(v) => setField(field.key, v)}
                  />
                </View>
              );
            }
            if (field.type === 'textarea' || field.type === 'text' || !field.type) {
              return (
                <Field
                  key={field.key}
                  label={field.label}
                  value={form[field.key] || ''}
                  onChangeText={(v) => setField(field.key, v)}
                  placeholder={field.hint}
                  minHeight={field.type === 'text' ? 44 : 64}
                  maxLength={field.maxLength}
                />
              );
            }
            return null;
          })}
        </SectionCard>
      ))
        : null}
      {activeWizard?.stepProTip && !onReviewStep ? (
        <ILText role="bodySm" color={G.ink} style={{ fontSize: 13, lineHeight: 18, marginTop: 8 }}>
          {`Pro tip: ${activeWizard.stepProTip}`}
        </ILText>
      ) : null}
      {wizardSteps?.length && !lastWizard ? (
        <Pressable
          onPress={() => setWizardIndex((i) => Math.min(i + 1, wizardSteps.length - 1))}
          style={{
            marginTop: 16,
            alignSelf: 'flex-end',
            backgroundColor: G.cta,
            paddingHorizontal: 18,
            paddingVertical: 12,
            borderRadius: 999,
          }}
        >
          <ILText role="label" color="#FFFFFF" style={{ fontSize: 14 }}>
            Save & continue →
          </ILText>
        </Pressable>
      ) : null}
      {wizardSteps?.length && lastWizard && definition.proTip ? (
        <View
          style={{
            marginTop: 16,
            padding: 12,
            borderRadius: 12,
            backgroundColor: G.pink,
            borderWidth: 1,
            borderColor: G.line,
          }}
        >
          <ILText role="bodySm" color={G.ink} style={{ fontSize: 13, lineHeight: 18 }}>
            {`Pro tip: ${definition.proTip}`}
          </ILText>
        </View>
      ) : null}
    </View>
  );
}
