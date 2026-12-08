/**
 * Audit every LEP journey task: hosted PDFs (HEAD), in-app vs external links.
 * Run before OTA: node scripts/verify-lep-task-pdfs.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const schedule = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'constants', 'lepTaskSchedule.json'), 'utf8')
);

const LEP_HOST = 'https://lmsironlady.web.app/templates/lep';

/** taskId → [{ label, url, pages?, external? }] — mirrors constants/lepResources.js */
const MATERIALS = {
  'lep-orientation-framework': [{ label: 'Leadership Essentials Program Information', url: `${LEP_HOST}/lep-program-framework.pdf` }],
  'lep-orientation-access': [{ label: 'Program Access Essentials', url: `${LEP_HOST}/program-access-essentials.pdf` }],
  'lep-via-survey': [{ label: 'VIA Character Survey', url: 'https://www.viacharacter.org', external: true }],
  'lep-prep-codesef-sheet': [{ label: 'What CoDeSeF is', url: `${LEP_HOST}/codesef-guidelines-template.pdf`, pages: [1] }],
  'lep-prep-nsdc': [{ label: 'Skill India Digital', url: 'https://www.skillindiadigital.gov.in', external: true }],
  'lep-orientation-schedule': [{ label: '(batch CMS PDF only)', cmsOnly: true }],
  'lep-day1-promises': [{ label: 'Promises and Agreements', url: `${LEP_HOST}/promises-and-agreements.pdf` }],
  'lep-day1-beliefs': [{ label: 'A-Game Beliefs Questionnaire', url: `${LEP_HOST}/a-game-beliefs-questionnaire.pdf` }],
  'lep-day1-agame-table': [{ label: 'A-Game Table Template', url: `${LEP_HOST}/a-game-table.pdf` }],
  'lep-day1-errc': [{ label: 'ERRC Table Template', url: `${LEP_HOST}/errc-template.pdf` }],
  'lep-day1-crucible': [{ label: 'Crucibles of Leadership', url: `${LEP_HOST}/crucibles-of-leadership.pdf` }],
  'lep-day1-assignment': [{ label: '(batch CMS PDF only)', cmsOnly: true }],
  'lep-day2-codesef': [{ label: 'What CoDeSeF is', url: `${LEP_HOST}/codesef-guidelines-template.pdf`, pages: [1] }],
  'lep-day2-responding': [{ label: 'Respond vs React', url: `${LEP_HOST}/powerful-responding-tactics.pdf` }],
  'lep-day2-relationships': [{ label: 'Maximise Key Relationships', url: `${LEP_HOST}/maximise-key-relationships.pdf` }],
  'lep-day2-purpose-peg': [
    { label: 'Purpose Peg Table', url: `${LEP_HOST}/purpose-peg-table.pdf` },
    { label: 'Purpose Peg Samples', url: `${LEP_HOST}/purpose-peg-samples.pdf` },
  ],
  'lep-day2-assignment': [{ label: '(batch CMS PDF only)', cmsOnly: true }],
  'lep-day4-roadmap-sample': [{ label: 'League roadmap sample', url: `${LEP_HOST}/league-roadmap-sample.pdf` }],
  'lep-day4-roadmap': [{ label: 'League roadmap sample', url: `${LEP_HOST}/league-roadmap-sample.pdf` }],
  'lep-resume-template-study': [{ label: 'Resume template', url: `${LEP_HOST}/resume-template.pdf` }],
  'lep-day5-instructions': [{ label: 'Shameless Pitch Instructions', url: `${LEP_HOST}/shameless-pitch-instructions.pdf` }],
  'lep-day6-guiding-stars': [
    { label: 'Guiding Stars Poster', url: 'https://lmsironlady-app.web.app/templates/lep/guiding-stars.pdf' },
  ],
};

async function headPdf(url) {
  try {
    const res = await fetch(url, { method: 'HEAD', redirect: 'follow' });
    const ct = String(res.headers.get('content-type') || '').toLowerCase();
    const ok = res.ok && (ct.includes('pdf') || /\.pdf(\?|$)/i.test(url));
    return { ok, status: res.status, ct };
  } catch (e) {
    return { ok: false, status: 0, ct: e.message };
  }
}

const tasks = schedule.tasks || [];
let fail = 0;
let warn = 0;

console.log('LEP task materials audit\n');
console.log('taskId | materials | check');
console.log('-------|----------|------');

for (const t of tasks) {
  const id = t.id;
  const mats = MATERIALS[id];
  if (!mats) {
    console.log(`${id} | — | OK (no hosted PDF in app)`);
    continue;
  }
  for (const m of mats) {
    if (m.cmsOnly) {
      console.log(`${id} | ${m.label} | CMS (test on device with batch)`);
      warn += 1;
      continue;
    }
    if (m.external) {
      console.log(`${id} | ${m.label} | EXTERNAL (browser by design)`);
      continue;
    }
    const { ok, status, ct } = await headPdf(m.url);
    if (ok) {
      const pages = m.pages?.length ? ` pages ${m.pages.join(',')}` : '';
      console.log(`${id} | ${m.label}${pages} | OK ${status} in-app PDF`);
    } else {
      console.log(`${id} | ${m.label} | FAIL ${status} ${ct}`);
      fail += 1;
    }
  }
}

console.log('\n---');
console.log(`Tasks in journey: ${tasks.length}`);
console.log(`CMS-only / manual: ${warn} rows`);
console.log(`Hosted PDF failures: ${fail}`);
if (fail > 0) {
  console.log('\nFix FAIL rows before OTA (upload to templates/lep or CMS).');
  process.exit(1);
}
console.log('\nNext: npx expo export --platform android --output-dir _tmp_verify');
console.log('Then test on phone (dev build or OTA), then npm run ota -- "message" once.');