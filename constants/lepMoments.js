/**
 * Words for the "Take a moment" cards on the LEP Home that she does on the card itself.
 * All of it is our own wording, for women leaders at work.
 */

/** "Say it stronger": what we often say, a stronger way to say it, and why it works. */
export const STRONGER_WORDS = [
  { weak: 'Sorry to bother you…', strong: 'Do you have two minutes?', why: 'You are asking for time, not for forgiveness.' },
  { weak: 'I just wanted to check…', strong: 'Where are we on this?', why: '“Just” makes a fair question sound small.' },
  { weak: 'I think maybe we should…', strong: 'I recommend we…', why: 'One clear word tells the room you have done the thinking.' },
  { weak: 'It was nothing, the team did it.', strong: 'Thank you. I led it, and the team delivered.', why: 'You can share the credit and still keep your part.' },
  { weak: 'Does that make sense?', strong: 'What questions do you have?', why: 'It invites questions without doubting what you said.' },
  { weak: 'I’ll try to finish it.', strong: 'You will have it by Thursday.', why: 'A date builds more trust than a promise to try.' },
  { weak: 'I’m no expert, but…', strong: 'Here is what I have seen work.', why: 'Your experience is the reason to listen.' },
  { weak: 'Can I say something?', strong: 'I want to add one point.', why: 'You are in the room. You do not need permission.' },
  { weak: 'I can’t take this on, sorry.', strong: 'I can do this, or the report. Which comes first?', why: 'You show the choice and let them set the priority.' },
  { weak: 'I was hoping for a raise.', strong: 'Here is what I delivered, and the pay that matches it.', why: 'Results first, then the ask.' },
  { weak: 'Whatever works for you.', strong: 'Tuesday at 11 works for me.', why: 'A clear choice saves everyone time, and your time counts.' },
  { weak: 'I got lucky.', strong: 'I worked for this, and I am proud of it.', why: 'Say it plainly, and others will remember it that way.' },
];

/** "Pick a brave card": three lie face down each time; she turns one over. */
export const BRAVE_CARDS = [
  { id: 'first', do: 'Speak in the first five minutes of your next meeting.', why: 'The first words are the hardest. After that you are in.' },
  { id: 'ask', do: 'Ask for one thing you have been waiting to be offered.', why: 'People cannot say yes to a request they never hear.' },
  { id: 'no', do: 'Say no to one thing that is not yours to carry.', why: 'It makes room for the work only you can do.' },
  { id: 'win', do: 'Tell your manager about one win from this week.', why: 'Good work is easier to reward when it is seen.' },
  { id: 'senior', do: 'Message one senior leader you admire.', why: 'Two honest lines are enough to begin.' },
  { id: 'praise', do: 'Praise a woman by name in front of others.', why: 'You lift her, and you show how leaders behave.' },
  { id: 'delegate', do: 'Hand over one task, and do not check on it today.', why: 'Trust is how a team grows.' },
  { id: 'talk', do: 'Start the conversation you have been putting off.', why: 'Ten awkward minutes can end weeks of worry.' },
  { id: 'pause', do: 'Pause for three seconds before you answer.', why: 'Silence reads as confidence.' },
  { id: 'feedback', do: 'Ask someone: “What is one thing I could do better?”', why: 'One question can save you a year of guessing.' },
  { id: 'post', do: 'Share one thing you learned this week on LinkedIn.', why: 'Someone out there needs exactly that line.' },
  { id: 'leave', do: 'Finish on time today, without explaining why.', why: 'Your rest does not need a reason.' },
];

/** `size` items for this turn, moving on each time and starting over at the end. */
export function momentSet(list, round, size = 3) {
  const start = (((round * size) % list.length) + list.length) % list.length;
  return Array.from({ length: size }, (_, i) => list[(start + i) % list.length]);
}
