/**
 * Office puzzles (LEP Learn) as CMS rows and back. Once the CMS holds any, the app shows that
 * list; until then, or with no internet, it shows the built-in one.
 */
import { PUZZLES, PUZZLE_TOPICS } from '../constants/leadershipPuzzles';

export const PUZZLE_LETTERS = ['A', 'B', 'C'];
const text = (v) => String(v || '').trim();

export const EMPTY_PUZZLE = {
  title: '',
  topic: PUZZLE_TOPICS[0],
  art: 'table',
  type: 'pick',
  ...Object.fromEntries(PUZZLE_LETTERS.flatMap((k) => [[`option${k}`, ''], [`why${k}`, '']])),
  answer: 'A',
  oops: '',
  body: '',
  today: '',
  book: '',
};

/** What stops a save, in plain words; nothing when it is fine. */
export function puzzleError(d) {
  if (!text(d.title)) return 'Write the situation first.';
  const filled = PUZZLE_LETTERS.filter((k) => text(d[`option${k}`]));
  if (new Set(filled.map((k) => text(d[`option${k}`]))).size !== filled.length) return 'Two answers are the same. Change one.';
  if (d.type === 'order') {
    if (filled.length < 3) return 'Fill in all three steps, in the right order.';
  } else {
    if (filled.length < 2) return 'Add at least two answers.';
    if (!filled.includes(d.answer)) return `The right answer is ${d.answer}, but that answer is empty.`;
    const noWhy = filled.find((k) => k !== d.answer && !text(d[`why${k}`]));
    if (noWhy) return `Say why answer ${noWhy} does not work. She sees it when she picks it.`;
  }
  if (!text(d.body)) return 'Write what she learns.';
  if (!text(d.today)) return 'Write one thing she can try today.';
  return '';
}

/** A CMS row as the app's puzzle, or null when something it needs is missing. */
export function puzzleFromRow(row) {
  if (!row || puzzleError(row)) return null;
  const base = {
    // The built-in ones keep their id, so what she has already solved still counts.
    id: row.puzzleId || `cms:${row.id}`,
    topic: text(row.topic),
    art: row.art,
    ask: text(row.title),
    trick: text(row.body),
    today: text(row.today),
    book: text(row.book),
  };
  const filled = PUZZLE_LETTERS.filter((k) => text(row[`option${k}`]));
  if (row.type === 'order') {
    const order = filled.map((k) => text(row[`option${k}`]));
    return { ...base, kind: 'order', order, show: [order[2], order[0], order[1]], oops: text(row.oops) || 'Not quite. Try another order.' };
  }
  return {
    ...base,
    options: filled.map((k) => (k === row.answer ? { t: text(row[`option${k}`]), right: true } : { t: text(row[`option${k}`]), why: text(row[`why${k}`]) })),
  };
}

export function puzzlesFromRows(rows) {
  const list = (rows || []).map(puzzleFromRow).filter(Boolean);
  return list.length ? list : PUZZLES;
}

/** The built-in puzzles as CMS rows, so CX can edit them and add their own. */
export function builtInPuzzleRows() {
  return PUZZLES.map((p) => {
    const answers = p.order ? p.order.map((t) => ({ t })) : p.options;
    const right = answers.findIndex((o) => o.right);
    return {
      ...EMPTY_PUZZLE,
      puzzleId: p.id,
      title: p.ask,
      topic: p.topic,
      art: p.art,
      type: p.order ? 'order' : 'pick',
      ...Object.fromEntries(answers.flatMap((o, i) => [[`option${PUZZLE_LETTERS[i]}`, o.t], [`why${PUZZLE_LETTERS[i]}`, o.why || '']])),
      answer: PUZZLE_LETTERS[Math.max(0, right)],
      oops: p.oops || '',
      body: p.trick,
      today: p.today,
      book: p.book,
    };
  });
}
