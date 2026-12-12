/** The words of the guided tours (components/il/Tour.js). `target` is the part each step lights. */

const HELP = { target: 'fab.help', title: 'Stuck? Tap me', body: 'Call our team from here, or see this tour again any time.' };

export const enrolledTour = (name) => [
  { title: `Welcome${name ? `, ${name}` : ''}`, body: 'This is your Home. Let me show you what is where. It takes less than a minute.' },
  { target: 'home.bhag', title: 'Your peak', body: 'This is your B-HAG, your big goal. Tap it to write it or change it.' },
  { target: 'home.trail', title: 'Today’s climb', body: 'Each stop is one small thing for today. Finish it and you walk up the trail. All done, and you reach camp.' },
  { target: 'home.step', title: 'Start here', body: 'Your next step is always in this card. Tap the red button and it opens.' },
  { target: 'header.calendar', title: 'Your class dates', body: 'All your live sessions. You can add them to your phone’s calendar.' },
  { target: 'tab.MyProgram', title: 'My Program', body: 'Your whole journey, week by week, with every task and session.' },
  { target: 'tab.Learn', title: 'Learn', body: 'Lessons, talks and podcasts. Watch them any time.' },
  { target: 'tab.Engage', title: 'Engage', body: 'Events, and the women climbing with you.' },
  HELP,
];

export const registeredTour = (name) => [
  { title: `Welcome${name ? `, ${name}` : ''}`, body: 'Your place is booked. Let me show you what is where. It takes less than a minute.' },
  { target: 'home.phase', title: 'Where you are', body: 'Your journey to Day 1, and the one thing to do now.' },
  { target: 'home.steps', title: 'Get ready here', body: 'Tap a step to finish it. You will be ready before Day 1.' },
  { target: 'header.calendar', title: 'Your dates', body: 'Your orientation and class days, all in one place.' },
  { target: 'tab.MyProgram', title: 'My Program', body: 'See what you will learn, week by week.' },
  { target: 'tab.Learn', title: 'Learn', body: 'Short talks and podcasts you can enjoy today.' },
  { target: 'tab.Engage', title: 'Engage', body: 'Events, and the women who will be with you.' },
  HELP,
];

export const guestTour = () => [
  { title: 'Welcome to Iron Lady', body: 'Let me show you around. It takes only a few seconds.' },
  { target: 'home.deck', title: 'Find your first step', body: 'Swipe these cards to see our programmes. Tap one to know more.' },
  { target: 'tab.Programs', title: 'Programs', body: 'All our programmes, side by side. Pick the one for you.' },
  { target: 'tab.Engage', title: 'Engage', body: 'Events near you, talks, podcasts and our community.' },
  { target: 'tab.Home', title: 'Home', body: 'Scroll down here for real stories and small practices you can try free.' },
];
