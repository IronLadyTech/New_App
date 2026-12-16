import { bmTaskGuide } from '../constants/bmTaskFlow';
import { getFormDefinition } from '../constants/lepFormTemplates';

/**
 * 100BM forms shown one part at a time (components/program/BmStepForm.js).
 * A part = { key, tab, title, fields: [{ id, label, hint, optional }] }.
 * `id` is where the answer lives in the saved form: "scenario", or "2.theme" for row 3 of a table.
 */

const str = (v) => String(v ?? '');
const has = (v) => str(v).trim().length > 0;

/** The web LMS form, cut into parts of a comfortable size. Same keys, so nothing is lost. */
const PARTS = {
  pitch: [
    { tab: 'Scenario', keys: ['scenario'], hints: ['Where things stand today, in two or three sentences.'] },
    { tab: 'Threat / opportunity', keys: ['threatOrOpportunity'], hints: ['What is at risk if nothing changes, or what could be won.'] },
    { tab: 'Solution', keys: ['solution'], hints: ['What you propose, and what you need from them.'] },
    { tab: 'Credibility', keys: ['credibility'], hints: ['Why you: results, experience or support you already have.'] },
  ],
  'strategy-problem': [
    { tab: 'Outcome', keys: ['expectedOutcome'] },
    { tab: 'Market', keys: ['marketSegments'] },
    { tab: 'Pain points', keys: ['painPoints'] },
    { tab: 'Value', keys: ['targetValue'] },
    { tab: 'Offer', keys: ['programsProducts'] },
  ],
  strategy: [
    { tab: 'The problem', title: 'The problem and the value', keys: ['expectedOutcome', 'marketSegments', 'painPoints', 'targetValue', 'programsProducts'] },
    { tab: 'The edge', title: 'How you win', keys: ['differentiation', 'competitorAnalysis'] },
    { tab: 'Customers', title: 'Leads, customers and stakeholders', keys: ['leadGeneration', 'customerAcquisition', 'stakeholderManagement'] },
    { tab: 'Delivery', title: 'How it gets done', keys: ['delivery', 'programDevelopment', 'issueManagement', 'qualityManagement', 'integration'] },
    { tab: 'People', title: 'Team and community', keys: ['organizationalModel', 'performanceManagement', 'communityManagement'] },
    { tab: 'Money and brand', title: 'Investment, returns and brand', keys: ['financialManagement', 'investments', 'brandPr'] },
  ],
};

const STEP_TEMPLATES = new Set(['theme', 'super-power', 'pitch', 'strategy-problem', 'strategy']);

/** Parts of this task's form, or null when the task is not drawn by BmStepForm. */
export function bmFormSteps(task) {
  if (!task) return null;
  if (task.type === 'text') {
    const form = bmTaskGuide(task.id)?.form;
    return form
      ? form.map((s) => ({ key: s.tab, tab: s.tab, title: s.title, fields: s.fields.map((f) => ({ ...f, id: f.key })) }))
      : null;
  }
  if (!STEP_TEMPLATES.has(task.templateId)) return null;
  const fields = getFormDefinition(task.templateId)?.fields || [];
  const table = fields.find((f) => f.type === 'table');
  if (table) {
    return table.rowLabels.map((name, i) => ({
      key: name,
      tab: name,
      title: name,
      fields: table.columns.map((c) => ({ id: `${i}.${c.key}`, label: c.label, hint: c.hint })),
    }));
  }
  const byKey = Object.fromEntries(fields.map((f) => [f.key, f]));
  const parts = PARTS[task.templateId];
  const placed = new Set(parts.flatMap((p) => p.keys));
  // A field added to the form later is never lost: it joins the last part.
  const rest = fields.filter((f) => !placed.has(f.key)).map((f) => f.key);
  return parts.map((p, i) => ({
    key: p.tab,
    tab: p.tab,
    title: p.title || byKey[p.keys[0]]?.label || p.tab,
    fields: [...p.keys, ...(i === parts.length - 1 ? rest : [])]
      .filter((k) => byKey[k])
      .map((k, n) => ({
        id: k,
        label: byKey[k].label,
        hint: p.hints?.[n] || byKey[k].hint,
        optional: byKey[k].required === false,
      })),
  }));
}

export function readBmValue(form, id) {
  const [row, col] = id.split('.');
  return str(col ? form?.rows?.[Number(row)]?.[col] : form?.[id]);
}

export function writeBmValue(form, id, value) {
  const [row, col] = id.split('.');
  if (!col) return { ...form, [id]: value };
  const rows = form?.rows || [];
  return { ...form, rows: rows.map((r, i) => (i === Number(row) ? { ...r, [col]: value } : r)) };
}

const allFields = (steps) => steps.flatMap((s) => s.fields);

/** { id: answer } for every box she has written in. */
export function bmAnswers(steps, form) {
  return Object.fromEntries(
    allFields(steps)
      .map((f) => [f.id, readBmValue(form, f.id)])
      .filter(([, v]) => has(v))
  );
}

/** Lay answers into blank boxes only; what she has typed is never replaced. */
export function fillBmBlanks(form, answers) {
  return Object.entries(answers || {}).reduce(
    (acc, [id, v]) => (has(v) && !has(readBmValue(acc, id)) ? writeBmValue(acc, id, v) : acc),
    form || {}
  );
}

export function bmStepDone(step, form) {
  const needed = step.fields.filter((f) => !f.optional);
  return (needed.length ? needed : step.fields).every((f) => has(readBmValue(form, f.id)));
}

/** What is still empty: "Theme 2: Key actions". */
export function bmMissing(steps, form) {
  return steps.flatMap((s) =>
    s.fields
      .filter((f) => !f.optional && !has(readBmValue(form, f.id)))
      .map((f) => (s.fields.length > 1 || steps.length === 1 ? (steps.length > 1 ? `${s.tab}: ${f.label}` : f.label) : s.tab))
  );
}

/** A "Write" task's boxes as one answer that reads well for CX and in the web LMS. */
export function composeBmText(steps, form) {
  return allFields(steps)
    .map((f) => `${f.label}:\n${readBmValue(form, f.id).trim()}`)
    .join('\n\n');
}

/** Back into boxes. null when the answer was not written by these boxes (older app, web LMS). */
export function parseBmText(steps, text) {
  const lines = str(text).replace(/\r\n/g, '\n').split('\n');
  const fields = allFields(steps);
  const at = [];
  for (const f of fields) {
    const from = at.length ? at[at.length - 1] + 1 : 0;
    const i = lines.findIndex((l, n) => n >= from && l.trim() === `${f.label}:`);
    if (i < 0) return null;
    at.push(i);
  }
  if (lines.slice(0, at[0]).some(has)) return null;
  return Object.fromEntries(
    fields.map((f, n) => [f.id, lines.slice(at[n] + 1, at[n + 1] ?? lines.length).join('\n').trim()])
  );
}

/** Her saved form, from the app ({ form }) or the web LMS ({ templateData }). */
export function savedBmForm(sub) {
  const td = sub?.templateData;
  if (td?.rows?.length) return { rows: td.rows };
  if (td?.fields && typeof td.fields === 'object') return td.fields;
  return sub?.form || {};
}

const ERRC_KEYS = ['Eliminate', 'Reduce', 'Raise', 'Create'];
const STORY_KEYS = [
  ['Villain', 'Villain'],
  ['Heroine', 'Entry of Heroine'],
  ['Methodology', 'What I brought in'],
  ['Outcome', 'Outcome'],
  ['Credibility', 'Credibility'],
];

/** Her answers in an earlier task, to read while she works: [{ title, lines: [{ label, text }] }]. */
export function earlierBmWork(task, sub) {
  if (!task || !sub) return [];
  const form = savedBmForm(sub);
  if (task.templateId === 'errc') {
    return (form.rows || [])
      .map((r) => ({
        title: str(r.activity || r.task).trim(),
        lines: ERRC_KEYS.filter((k) => has(r[k])).map((k) => ({ label: k, text: str(r[k]).trim() })),
      }))
      .filter((g) => g.lines.length);
  }
  if (task.templateId === 'core-brand-story') {
    return [1, 2, 3]
      .map((n) => ({
        title: str(form[`story${n}Title`]).trim() || `Story ${n}`,
        lines: STORY_KEYS.filter(([k]) => has(form[`story${n}${k}`])).map(([k, label]) => ({
          label,
          text: str(form[`story${n}${k}`]).trim(),
        })),
      }))
      .filter((g) => g.lines.length);
  }
  const steps = bmFormSteps(task);
  if (steps) {
    const answers = task.type === 'text' ? parseBmText(steps, sub.textValue) : form;
    if (answers) {
      return steps
        .map((s) => ({
          title: s.fields.length > 1 ? s.tab : '',
          lines: s.fields
            .filter((f) => has(readBmValue(answers, f.id)))
            .map((f) => ({ label: f.label, text: readBmValue(answers, f.id).trim() })),
        }))
        .filter((g) => g.lines.length);
    }
  }
  return has(sub.textValue) ? [{ title: '', lines: [{ label: '', text: str(sub.textValue).trim() }] }] : [];
}
