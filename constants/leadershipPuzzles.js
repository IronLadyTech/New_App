/**
 * One-minute office puzzles for women leaders: office politics, leadership, teams and the
 * everyday situations of corporate life. No riddles and no math. Each is built on an idea from a
 * leadership book; the wording is ours and `book` says where the idea comes from. Two kinds:
 * `pick` (one answer is right) and `order` (tap them in the right order). `why` answers a wrong
 * pick, so a mistake teaches something too. `topic` is shown above the question.
 * CX can change the list in the CMS (Guest app > Office puzzles); these show until then.
 */
const POLITICS = 'Office politics';
const LEADING = 'Leadership';
const TEAM = 'Your team';
const CORPORATE = 'Corporate life';
export const PUZZLE_TOPICS = [POLITICS, LEADING, TEAM, CORPORATE];

export const PUZZLES = [
  {
    id: 'credit',
    topic: POLITICS,
    art: 'bulb',
    ask: 'In the leadership meeting, a colleague presents your idea as his own. What do you do?',
    options: [
      { t: 'Say “That was my idea”', why: 'True, but the room now remembers an argument, not the idea.' },
      { t: 'Stay quiet and tell your boss later', why: 'By then the room has put his name on it.' },
      { t: 'Say “Glad you picked up my idea. Here is the next step.”', right: true },
    ],
    trick: 'You thank him and take the idea back in one sentence. Then you lead what happens next, and nobody has to take sides.',
    today: 'Keep one line ready: “Thanks for picking up my point. Let me add to it.”',
    book: 'Feminist Fight Club, Jessica Bennett',
  },
  {
    id: 'team',
    topic: TEAM,
    art: 'people',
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
  {
    id: 'before-meeting',
    topic: POLITICS,
    art: 'table',
    ask: 'On Friday the leadership team decides on your proposal. Where do you win the yes?',
    options: [
      { t: 'In short one-to-one talks before Friday', right: true },
      { t: 'In the room, with strong slides', why: 'People hearing it for the first time look for reasons to wait.' },
      { t: 'In a long email the night before', why: 'Most will not read it, and you will not hear their doubts.' },
    ],
    trick: 'Big decisions are mostly made before the meeting. Talk to each person first, and their doubts become changes in your plan.',
    today: 'Pick your next big meeting. Speak to one decision-maker before it.',
    book: 'The Toyota Way, Jeffrey K. Liker',
  },
  {
    id: 'deadline',
    topic: CORPORATE,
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
    id: 'new-team',
    topic: LEADING,
    art: 'talk',
    ask: 'You have just been made head of a team that is struggling. What do you do in week one?',
    options: [
      { t: 'Announce your plan, so they see a strong leader', why: 'You would be fixing a problem you have not understood yet.' },
      { t: 'Ask everyone in the team the same few questions', right: true },
      { t: 'Bring in people you trust', why: 'The team hears that you have already given up on them.' },
    ],
    trick: 'Same questions, different answers: that is where the real problem shows. Learn first, then change.',
    today: 'Ask two people the same question: “What should we stop doing?”',
    book: 'The First 90 Days, Michael D. Watkins',
  },
  {
    id: 'sponsor',
    topic: POLITICS,
    art: 'ladder',
    ask: 'The promotion list is decided in a room you are not in. Who helps you most?',
    options: [
      { t: 'A mentor who gives you good advice', why: 'Advice makes you ready. It does not say your name in that room.' },
      { t: 'Your good work, which speaks for itself', why: 'Work cannot speak in a room where nobody brings it up.' },
      { t: 'A senior leader who will speak up for you', right: true },
    ],
    trick: 'A mentor talks to you. A sponsor talks about you, when it counts. You need both.',
    today: 'Name one senior leader who knows your results. If there is none, choose who it should be.',
    book: 'Forget a Mentor, Find a Sponsor, Sylvia Ann Hewlett',
  },
  {
    id: 'mistake',
    topic: TEAM,
    art: 'page',
    ask: 'Your colleague’s slides have a big mistake. She presents in one hour. What is the kind thing to do?',
    options: [
      { t: 'Tell her now, in private, and say what to fix', right: true },
      { t: 'Say nothing, she is nervous', why: 'She will find out in front of everyone.' },
      { t: 'Tell her gently afterwards', why: 'Gentle, and one hour too late.' },
    ],
    trick: 'Staying silent protects your comfort, not her. Care about her and say it clearly.',
    today: 'Give one honest piece of feedback that you have been sitting on.',
    book: 'Radical Candor, Kim Scott',
  },
  {
    id: 'other-department',
    topic: CORPORATE,
    art: 'bridge',
    ask: 'Another department keeps delaying the work you need. You are not their boss. What moves them?',
    options: [
      { t: 'Tell your boss and theirs', why: 'It may work once. Next time they will help you last.' },
      { t: 'Find out what they are measured on, and help with that', right: true },
      { t: 'Send a reminder every morning', why: 'Now your name in their inbox feels like a problem.' },
    ],
    trick: 'Without authority, you trade. Help them with what matters to them, and your work moves up their list.',
    today: 'Ask one person in another team: “What are you under pressure for this month?”',
    book: 'Influence Without Authority, Allan R. Cohen and David L. Bradford',
  },
  {
    id: 'quick-yes',
    topic: LEADING,
    art: 'table',
    ask: 'You share a risky plan and your whole team agrees in two minutes. What do you do?',
    options: [
      { t: 'Start at once, everyone is with you', why: 'You will hear the doubts later, in the corridor.' },
      { t: 'Take a quick vote to be sure', why: 'Hands go up for the boss. You still do not know what worries them.' },
      { t: 'Ask each person what could go wrong', right: true },
    ],
    trick: 'A fast yes often means people do not feel safe to disagree. If they cannot argue with the plan, they will not truly commit to it.',
    today: 'In your next meeting ask: “What are we not saying?” Then wait.',
    book: 'The Five Dysfunctions of a Team, Patrick Lencioni',
  },
  {
    id: 'circle',
    topic: POLITICS,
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
    id: 'bad-news',
    topic: TEAM,
    art: 'umbrella',
    ask: 'A team member tells you she sent a client the wrong figures. What do you say first?',
    options: [
      { t: '“Thank you for telling me early. What do we fix first?”', right: true },
      { t: '“How could this happen?”', why: 'Next time she will wait, and you will hear it from the client.' },
      { t: '“Do not worry, I will handle it.”', why: 'Kind, but she loses the chance to put it right.' },
    ],
    trick: 'How you take bad news decides how soon you get the next one. Fix it first. Ask what went wrong after.',
    today: 'Thank one person who tells you something you did not want to hear.',
    book: 'The Fearless Organization, Amy C. Edmondson',
  },
  {
    id: 'raise',
    topic: CORPORATE,
    art: 'steps',
    ask: 'You ask for a raise. Your manager says there is no budget. What do you say next?',
    options: [
      { t: '“I understand, thank you.”', why: 'The talk is over, and next year starts from zero.' },
      { t: '“What would it take, and when can we decide?”', right: true },
      { t: '“Then I will start looking outside.”', why: 'A threat you may have to carry out, before you know what is possible.' },
    ],
    trick: 'A no today is often only about today. Ask for the condition and the date, and the no turns into a plan.',
    today: 'Write down one thing you have wanted to ask for, and the date you will ask.',
    book: 'Ask for It, Linda Babcock and Sara Laschever',
  },
  {
    id: 'why',
    topic: LEADING,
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
    id: 'shared-people',
    topic: CORPORATE,
    art: 'people',
    ask: 'Sales and Operations both want the same analyst next month. You have to decide. What comes first?',
    options: [
      { t: 'Give each of them half her time', why: 'Fair, but both may get too little to finish anything.' },
      { t: 'Give her to the team that brings in money', why: 'One wins, and the other remembers it.' },
      { t: 'Ask each what they need her to do', right: true },
    ],
    trick: 'They argue about a person, but they need a result. Perhaps one needs a report by the 5th and the other needs help after the 20th.',
    today: 'When two people want the same thing, ask each one “What for?”',
    book: 'Getting to Yes, Roger Fisher and William Ury',
  },
  {
    id: 'star',
    topic: TEAM,
    art: 'star',
    ask: 'Your best performer is rude to everyone, and two people want to leave. What do you do?',
    options: [
      { t: 'Wait until the quarter closes, his numbers are too good', why: 'You may save the quarter and lose two good people.' },
      { t: 'Tell him respect is part of the job, and set a date to review it', right: true },
      { t: 'Ask the others to be patient with him', why: 'They hear that results excuse anything.' },
    ],
    trick: 'The team watches what you allow. One brilliant, rude person can cost more than he brings in.',
    today: 'Name one behaviour you have been putting up with. Decide when you will talk about it.',
    book: 'No Rules Rules, Reed Hastings and Erin Meyer',
  },
  {
    id: 'challenged',
    topic: POLITICS,
    art: 'bars',
    ask: 'In front of your boss, a colleague says “Your numbers look wrong.” What is your best reply?',
    options: [
      { t: '“My numbers are correct.”', why: 'Now it is you against him, and nobody is looking at the numbers.' },
      { t: '“Let us take this offline.”', why: 'The doubt stays in the room after you leave it.' },
      { t: '“Which one worries you? Let us look at it.”', right: true },
    ],
    trick: 'A calm question moves everyone from who is right to what is right. A real doubt gets fixed, and an empty one ends there.',
    today: 'When someone pushes back today, ask one question before you defend.',
    book: 'Crucial Conversations, Kerry Patterson, Joseph Grenny, Ron McMillan and Al Switzler',
  },
  {
    id: 'calendar',
    topic: LEADING,
    art: 'calendar',
    kind: 'order',
    ask: 'It is Monday and your week is empty. Tap what goes into your calendar first, next and last.',
    order: ['The pitch to the board', 'One-to-ones with your team', 'Email and approvals'],
    show: ['Email and approvals', 'The pitch to the board', 'One-to-ones with your team'],
    oops: 'The week filled up, and the big thing did not fit. Try again.',
    trick: 'Email fills any space you give it. Put in the work that moves your career first, then your people, and let the rest fit around them.',
    today: 'Block one hour tomorrow for your biggest piece of work, before you open your inbox.',
    book: 'First Things First, Stephen R. Covey',
  },
];

/** A different puzzle each day, the same one all day. */
export function puzzleIndexFor(iso, total = PUZZLES.length) {
  const day = Math.floor(Date.parse(`${iso}T00:00:00Z`) / 864e5);
  return Number.isFinite(day) ? day % total : 0;
}
