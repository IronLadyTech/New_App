/**
 * Short puzzles built on well-known ideas from leadership books. The wording is ours; `book` says
 * where the idea comes from. Two kinds: `pick` (one answer is right) and `order` (tap them in the
 * right order). `why` answers a wrong pick, so a mistake teaches something too.
 */
export const PUZZLES = [
  {
    id: 'orange',
    art: 'orange',
    ask: 'Two managers both want the last orange. What do you do first?',
    options: [
      { t: 'Cut it in half', why: 'Fair, but each gets only half of what she needs.' },
      { t: 'Ask each one why she wants it', right: true },
      { t: 'Give it to the senior one', why: 'One wins, and the other remembers it.' },
    ],
    trick: 'One wanted the juice. The other wanted the peel for a cake. Both could have had all of it.',
    today: 'When you hear a no today, ask one “why” before you answer.',
    book: 'Getting to Yes, Roger Fisher and William Ury',
  },
  {
    id: 'jar',
    art: 'jar',
    kind: 'order',
    ask: 'Everything fits in this jar, if it goes in the right order. Tap what goes in first.',
    order: ['Rocks', 'Pebbles', 'Sand'],
    show: ['Sand', 'Rocks', 'Pebbles'],
    oops: 'Now something will not fit. Empty the jar and try again.',
    trick: 'Sand is your email. Rocks are the three things that move your career. Sand first, and the rocks never get in.',
    today: 'Put one rock in tomorrow’s calendar before you open your inbox.',
    book: 'First Things First, Stephen R. Covey',
  },
  {
    id: 'pen',
    art: 'pen',
    ask: 'A notebook and a pen cost ₹110 together. The notebook costs ₹100 more than the pen. How much is the pen?',
    options: [
      { t: '₹10', why: 'That is the quick answer. Then the notebook is ₹110, and the two cost ₹120.' },
      { t: '₹5', right: true },
      { t: '₹15', why: 'Then the notebook is ₹115, already more than the total.' },
    ],
    trick: 'Most people say ₹10, at once and with confidence. A fast answer feels exactly like a right one.',
    today: 'Before your next big yes, take one slow minute to check it.',
    book: 'Thinking, Fast and Slow, Daniel Kahneman',
  },
  {
    id: 'march',
    art: 'march',
    ask: 'A very long walk. One team does 20 miles every day, whatever the weather. The other does 40 on good days and rests on bad ones. Who is the safer bet?',
    options: [
      { t: 'The 20-mile team', right: true },
      { t: 'The 40-mile team', why: 'They burn out on good days, then lose the bad ones.' },
      { t: 'It depends on the weather', why: 'That is the trap. One team made sure it does not.' },
    ],
    trick: 'Steady beats fast. The team with a daily number never has to ask if today counts.',
    today: 'Pick one small number you can do even on your worst day. Do it today.',
    book: 'Great by Choice, Jim Collins and Morten T. Hansen',
  },
  {
    id: 'deadline',
    art: 'clock',
    ask: 'Your boss cuts your deadline in half. Which first sentence works best?',
    options: [
      { t: '“That is impossible.”', why: 'Now you are arguing about you, not about the work.' },
      { t: '“Fine, I will manage.”', why: 'You have agreed before anyone looked at what has to go.' },
      { t: '“How am I supposed to do that?”', right: true },
    ],
    trick: 'Asked calmly, it is not a no. It makes the other person think about your problem and solve it with you.',
    today: 'Say it once, softly, and then stay quiet.',
    book: 'Never Split the Difference, Chris Voss',
  },
  {
    id: 'ladder',
    art: 'ladder',
    ask: 'Some people mostly give, some mostly take, some keep the score even. Who is most often at the very top?',
    options: [
      { t: 'The takers', why: 'They can rise fast, but people remember and they often fall.' },
      { t: 'The ones who keep score', why: 'They usually end up in the middle.' },
      { t: 'The givers', right: true },
    ],
    trick: 'Givers are at the top and also at the bottom. The ones at the top give a lot, and also protect their own time.',
    today: 'Help one person today in five minutes or less.',
    book: 'Give and Take, Adam Grant',
  },
  {
    id: 'mistake',
    art: 'page',
    ask: 'Your colleague’s slides have a big mistake. She presents in one hour. What is the kind thing to do?',
    options: [
      { t: 'Say nothing, she is nervous', why: 'She will find out in front of everyone.' },
      { t: 'Tell her now, in private, and say what to fix', right: true },
      { t: 'Tell her gently afterwards', why: 'Gentle, and one hour too late.' },
    ],
    trick: 'Staying silent protects your comfort, not her. Care about her and say it clearly.',
    today: 'Give one honest piece of feedback that you have been sitting on.',
    book: 'Radical Candor, Kim Scott',
  },
  {
    id: 'candle',
    art: 'candle',
    ask: 'You get a candle, matches and a box of tacks. Fix the candle to the wall so no wax drips on the table. What is the key?',
    options: [
      { t: 'The matches', why: 'Melted wax will not hold it up.' },
      { t: 'The tacks', why: 'On their own they will not hold a candle.' },
      { t: 'The box', right: true },
    ],
    trick: 'Empty the box, tack it to the wall, stand the candle in it. People miss it because they see the box as packaging.',
    today: 'Look at one thing you call “only admin”. What else could it do for you?',
    book: 'Drive, Daniel H. Pink',
  },
  {
    id: 'circle',
    art: 'circle',
    ask: 'It is 9 in the morning and three things are on your mind. Which one gets your first hour?',
    options: [
      { t: 'Rumours about a new structure', why: 'You care about it, but you cannot move it.' },
      { t: 'The pitch you send your boss today', right: true },
      { t: 'A rival who was promoted', why: 'That hour changes nothing for you.' },
    ],
    trick: 'Worry about what you cannot change and your influence shrinks. Work on what you can and it grows.',
    today: 'Write down three worries. Cross out the ones you cannot touch.',
    book: 'The 7 Habits of Highly Effective People, Stephen R. Covey',
  },
  {
    id: 'why',
    art: 'rings',
    kind: 'order',
    ask: 'Thirty seconds in the lift with your CEO. Tap the parts of your pitch in the order that moves people.',
    order: ['Why it matters', 'How you do it', 'What you do'],
    show: ['What you do', 'Why it matters', 'How you do it'],
    oops: 'She is already looking at her phone. Try another order.',
    trick: 'Most people start with what they do. People are moved by why you do it.',
    today: 'Rewrite the first line of your next message so it starts with the why.',
    book: 'Start with Why, Simon Sinek',
  },
  {
    id: 'team',
    art: 'talk',
    ask: 'Someone in your team brings you a problem. Which reply makes her stronger?',
    options: [
      { t: '“Leave it with me.”', why: 'Now you have the problem, and she has learned to bring you more.' },
      { t: '“What would you do?”', right: true },
      { t: '“Here is what to do.”', why: 'Quick today. Tomorrow she will ask again.' },
    ],
    trick: 'Good leaders do not have all the answers. They ask the question that makes others find one.',
    today: 'Answer one question today with a question.',
    book: 'Multipliers, Liz Wiseman',
  },
];

/** A different puzzle each day, the same one all day. */
export function puzzleIndexFor(iso) {
  const day = Math.floor(Date.parse(`${iso}T00:00:00Z`) / 864e5);
  return Number.isFinite(day) ? day % PUZZLES.length : 0;
}
