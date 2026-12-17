/**
 * Every Iron Lady story we can show a guest: the 70 written stories on iamironlady.com (id = the
 * story's number there) and the women who tell theirs on Iron Lady's YouTube channel.
 *
 * Each line is shortened from her own published story; nothing is added. Private health details
 * some women shared on the website are left out here on purpose.
 *
 * [id, name, role, topics, before, after, big, { mc: started with the Masterclass, v: video, t: length }]
 */
import { ABOUT, LINKEDIN } from './womenAbout';

const yt = (id) => `https://www.youtube.com/watch?v=${id}`;

const ROWS = [
  // Told on video
  ['lakshmi', 'Lakshmi Nayak', 'Head of Legal & Compliance', 'board', 'Started as a receptionist', 'Became a board member', 'Board', { v: 'lJtUT5aq6es', t: '1 min' }],
  ['gunjan', 'Gunjan Singh', 'Technology sales leader', 'pay politics', 'Waited for a promotion that never came', 'Pitched for herself and got a ₹1 crore+ role', '₹1Cr', { v: 'GCqjoQOLDlU', t: '28 min' }],
  ['buvaneswari', 'Buvaneswari Sankarrajan', 'Director, family food business', 'start', 'Was told the business is “not for women”', 'Grew it to ₹5 crore in two years', '₹5Cr', { v: 't_BCDiMWubs', t: '23 min' }],
  ['swapna', 'Swapna Ponakampalli', 'Managing Director, India', 'start', 'A software engineer in a 9-to-5 job', '$4 million in revenue in two years', '$4M', { v: 'KWJx0wQAq4E', t: '23 min' }],
  ['nidhi', 'Nidhi Sharda', 'Global business leader', 'board', 'First girl in her family to study engineering', 'From civil engineer to the C-suite', 'C-suite', { v: 'PfLLQzB90Jw', t: '17 min' }],
  ['paramjit', 'Paramjit Sodhi', 'AVP, Business Relations', 'board', 'Stuck in middle management', 'Now an Assistant Vice President', 'AVP', { v: 'FT4IFqfppL0', t: '4 min' }],
  ['rajeshwari', 'Rajeshwari Barikar', 'QA to Scrum Master', 'pay', 'Earned ₹17 lakh a year', 'Now earns ₹40 lakh a year', '₹40L', { v: 'f0LF8qVpX64', t: '2 min' }],
  ['renimol', 'Renimol Robert', 'Client Engineering, IBM', 'pay', 'A year earlier, on a smaller salary', 'A 50% salary hike in one year', '+50%', { v: 'SPJUK2e0sow', t: '2 min' }],
  ['nazra', 'Nazra Khatoon', 'Operations & Sales Head', 'presence back', 'Had lost her confidence', 'Interviewed for manager, hired as Operations Head', 'Head', { v: 'P98TafL77bE', t: '3 min' }],
  ['rajgeetha', 'Rajgeetha Balamurali', 'Head of Academics and L&D', 'board presence', 'Led a team of 25', 'Now leads 250 people', '250', { v: 'WRwP3uwoHZ0', t: '5 min' }],
  ['malini', 'Malini Shivaraj', 'Senior IT Manager, 22+ years', 'back politics', 'Career breaks and office politics', 'Rebuilt her confidence and her career', 'Back', { v: 'IWFesr0hdjQ', t: '4 min' }],
  ['prabhjot', 'Prabhjot Sandhu', 'Digital marketing specialist', 'presence brand', 'Unsure of her own voice', 'Owns it, with the Shameless Pitch', 'Voice', { v: 'mBibyBlCcFw', t: '1 min' }],
  ['eunice', 'Eunice Stephen', 'Founder, Rehab Center for Women', 'start', '25 years in top management', 'Left it to rescue women: 200+ lives changed', '200+', { v: '6TW_KcN_S-Y', t: '4 min' }],
  ['sunita', 'Sunita Shrestha', 'Sales expert', 'politics', 'Great results, drained by workplace politics', 'Took charge of her career and her peace of mind', null, { v: 'GQdJIWL8Z70', t: '4 min' }],
  ['rekha', 'Rekha Nagaraj', 'Vice President, HR & Admin', 'board politics', 'Seen as “support”, never as strategy', 'Pitching for global CXO roles, with offers in hand', 'CXO', { v: 'Z7V1S_V7jV0', t: '4 min' }],
  ['shilpa', 'Shilpa K', 'Managing Director, Janavi Academy', 'back start', 'Had to rebuild after a setback', 'Has trained more than 2,500 teachers', '2,500', { v: 'qLj2PYqSsWs', t: '2 min' }],
  ['neha-agarwal', 'Neha Agarwal', 'GSI Leader, India, Amazon', 'pay', 'Stuck and uncertain in her career', 'Her salary has grown so often she has lost count', null, { v: '3NXgm-WEg6c', t: '1 min' }],
  ['padmashri', 'Padmashri Suresh', 'Global Practice Director, HCLTech', 'board presence', 'Told she was not fit for tech leadership', 'Leads technology at a global company', null, { v: 'zbl5cQUonCM', t: '27 min' }],
  ['pallavi', 'Pallavi Waghmare', 'Supply chain expert', 'presence', 'Told she was too soft-spoken for tough jobs', 'Leads in a field run mostly by men', null, { v: 'lvHcGgv-cvI', t: '17 min' }],
  ['karishma', 'Karishma Kumar', 'Director, digital technology', 'both', 'Told: “You just had a baby. Focus on that.”', 'Chose both. She leads, and she is a mother', 'Both', { v: 'sfHZriNVsMU', t: '31 min' }],
  ['mohini', 'Mohini Hanwate', 'Global supplier quality lead', 'pay', 'Never negotiated her salary in 21 years', 'Now tells women: your work will not speak for you', null, { v: 'Hffiu7CaaiA', t: '37 min' }],
  ['priyanka', 'Priyanka Singla', 'Global business leader', 'board presence', 'Often the only woman in the room', 'From factory floors to the boardroom', null, { v: 'ZwFbODBs6A4', t: '1 h' }],
  ['charu', 'Charu Sharma', 'Global technology leader', 'presence', 'Calls herself a “below average” student', 'Now a top voice in security and privacy', null, { v: 'iojBq7le-bc', t: '45 min' }],

  // Written stories on iamironlady.com
  ['457', 'Vibhooti Pathak', 'IT technical lead', 'pay back', 'Out of work for almost a year', 'Was offered a 90% hike. Held out, and got 150%', '150%', { mc: 1 }],
  ['429', 'Rasika Chaudhari', 'Software test specialist', 'back pay', '3 years at home after her daughter was born', 'Pitched her worth and came back with a 100% hike', '100%'],
  ['428', 'Vijayalakshmi Babukumar', 'VP Marketing, Flashkart India', 'politics board', 'Pushed to resign, often the only woman there', 'Vice President of Marketing', 'VP'],
  ['155', 'Tejashree Vaidya', 'Finance consultant', 'back', 'Away from corporate life for 8 years', 'A job at an MNC with a 55% hike', '55%', { mc: 1 }],
  ['449', 'Jyotirmayee', 'IT DevOps leader', 'brand board', 'Had looked at many programs, still no mentor', 'Two promotions, all the way to Vice President', 'VP', { mc: 1 }],
  ['458', 'Lisa Inasu', 'Assistant Director, EY', 'pay', '4 years without an award, bonus or promotion', 'A bonus of two months’ salary, in 8 months', '2×', { mc: 1 }],
  ['448', 'Prabhulingamma Biradar', 'R&D lead, telecom', 'pay', 'Hoped for a 30% hike that never came', 'A 150% hike and her first manager role', '150%'],
  ['427', 'Shoba Konidala', 'Head of talent acquisition, ANSR', 'both pay', 'Tired of balancing home and work all the time', 'A leadership role with an 80% hike, in one month', '80%'],
  ['140', 'Minal Bhagat', 'Co-founder, Ekin', 'start', 'A star salesperson, taken for granted', 'Built a company from zero to ₹30 crore in 3 years', '₹30Cr', { v: 'B61EhsfXgTI', t: '1 min' }],
  ['145', 'Rishika Sood', 'Lead software developer, TSYS', 'pay both', 'A new mother, made to feel she wasn’t enough', 'A specialist role with a 100% hike', '100%', { v: 'wq9rE0He9gg', t: '1 min' }],
  ['441', 'Dr. Ruhi Satija', 'Consultant psychiatrist', 'both', 'Planned to scale back once her baby came', 'Back in two weeks by choice, at two more hospitals', '2 wks'],
  ['453', 'Vaishnavi', 'webMethods developer', 'pay', 'Didn’t know how to ask for a promotion', 'Asked for it. Promoted, with 23% more pay', '23%'],
  ['432', 'Lt Col Amarjeet Kaur Gulati', 'Indian Army veteran', 'presence start', 'An officer in a world run by men', 'Built her own brand, Soldier’s Spice', 'Lt Col', { v: '3gKYCOArGVU', t: '1 min' }],
  ['418', 'Akriti Anand', 'Digital transformation expert', 'politics', '5 years of “average” ratings and excuses', 'Spoke up once and was rated an over-achiever', null, { mc: 1 }],
  ['2674', 'Biruda Virkud', 'Global education strategist', 'politics board', 'Caught in office politics, waiting to be noticed', 'Chief Mentor on her own terms', null],
  ['450', 'Arifa', 'AGM, pharma company', 'politics presence', 'Had never once asked for a raise', 'Speaks up, and handles politics without fear', null],
  ['426', 'Mansi Kulshreshtha', 'Key Account Manager, Novozymes', 'presence', 'Applied for a business role and didn’t get it', 'Got it as a promotion: the only woman in sales', 'Only 1'],
  ['434', 'Prachi Gujare', 'Project manager', 'presence', 'Under-confident, always on the defensive', 'Says what she thinks, at work and at home', null, { mc: 1 }],
  ['437', 'Preeti Chitkara', 'Head of PR & International Relations', 'both brand', 'Expected to do it all, and settle for less', 'From assistant professor to Head of PR', 'Head'],
  ['421', 'Rownmani', 'QA tech lead', 'pay', 'Worked morning to night, couldn’t convince her boss', 'A job offer from IBM with a 100% hike', '100%'],
  ['146', 'Sajita Thomas', 'HR Head, Diebold Nixdorf', 'pay board', 'Doing well, but knew she was not done yet', 'A new job with over 100% more pay', '100%+'],
  ['139', 'Lakshmi Shankar', 'Software quality specialist', 'back both', 'Back after 2.5 years, behind people she had trained', 'Best Quality Manager, with a 32% hike', '32%'],
  ['142', 'Monika I Upadhyay', 'Project leader', 'brand pay', 'Good track record, no confidence for a senior role', 'Promoted, with a 50% hike offer in hand', '50%'],
  ['456', 'Sonia Mehla', 'Software specialist', 'back pay', 'Low on confidence and self-belief', 'Project Manager at a bigger MNC, 70% more pay', '70%'],
  ['158', 'Gowri Mani', 'Cost accountant', 'back pay', 'Out of a job for 6 months', 'A 50% salary hike within 6 months', '50%'],
  ['151', 'Shweta Kelkar', 'Chief Product Officer', 'board', 'Raising her son alone after losing her husband', 'From IT project manager to Chief Product Officer', 'CPO'],
  ['153', 'Nilmani Gandhi', 'Mediator, arbitrator and lawyer', 'brand board', 'Her work stopped at two city courts', 'Recognised across the world in 12 months', '12 mo', { v: 'GOyWuM1dM-g', t: '15 min' }],
  ['443', 'Mahalakshmi Samson', 'Life coach and psychologist', 'both start', 'Busy all day, always last on her own list', '40% more revenue in 4 months', '40%'],
  ['126', 'Dhivya Sriram', 'Owner, Anil Engineering', 'both start', 'Mother, wife and boss of 75 people. Burnt out', '30% more turnover and a second shift running', '30%'],
  ['447', 'Ranjitha Raj', 'Founder, Mental Health Academy India', 'brand start', 'A shy woman from a small town', 'CEO, with leads from India and overseas', 'CEO'],
  ['436', 'Sheetal Vijay', 'Founder, Charisma Mind', 'start', 'A solo founder juggling home, clients and team', 'Signed her first ₹2 crore client', '₹2Cr'],
  ['445', 'Neha Singh Chauhan', 'Project strategist', 'start presence', 'Ran everything, yet stayed quiet with clients', 'Closed deals worth up to ₹30 lakh', '₹30L'],
  ['425', 'Manasi Purandare', 'HR professional', 'presence', 'Not confident enough to share an opinion', 'Consulted in meetings, and now at a Big 4 firm', 'Big 4'],
  ['455', 'Dr. Padmaja Rani', 'Counselling psychologist', 'brand', 'Wanted a mentor who understood her', 'Posted on LinkedIn until people took notice', null, { mc: 1 }],
  ['460', 'Hema Vinod', 'Author and educationist', 'brand start', 'Home after UNICEF, unsure what came next', 'A bestselling author with her own brand', 'Author'],
  ['440', 'Molika Garg', 'Senior manager and author', 'start both', 'Had wanted to write a book for years', 'Wrote and published it in 4 months', '4 mo'],
  ['419', 'Dr. Poonam Gupta', 'Eye surgeon and founder, Chubears', 'start', '15 to 20 online orders a month', 'At least 6 times more orders in 8 months', '6×'],
  ['136', 'Chaitra Prakash Sangal', 'Senior HR professional', 'pay', 'Looked for the right job for 2 years', 'Found it in 3 months, with more than she hoped', '3 mo'],
  ['143', 'Sanjukta Roy', 'CEO, DigiGenie Solutions', 'politics start', 'Left her job over a promotion that never came', 'Founder and CEO of her own company', 'CEO'],
  ['141', 'Rina Kakkar', 'Numerologist', 'start', '27 years in corporate, shy about her real calling', 'Doubled her sales', '2×'],
  ['134', 'Dr. Seemaa Tawri', 'Founder, Naturoo', 'brand start', 'Dreamt of a known brand, with no idea how', 'Visible across the world in months', '3 mo'],
  ['128', 'Dr. Reshma', 'Founder, The Catalyst', 'start', 'Finishing a PhD, unsure what came next', 'From job-seeker to job-giver', null, { v: 'mKm2fZIZEwU', t: '1 min' }],
  ['125', 'Anghrija Basu', 'Director, eSign company', 'start', 'A small-town business, then the lockdown', 'Orders from across the country', null, { mc: 1, v: '2nhdlg40Mvk', t: '1 min' }],
  ['127', 'Dr. Harshita Sharma', 'Education entrepreneur', 'start', 'Believed women had less power than men', 'Turned her business around and wrote 8 books', '8'],
  ['433', 'Dr. Sudhi A Kamboj', 'Head of breast surgery', 'presence start', 'A skilled surgeon who doubted herself', 'Founded a surgeons’ society with national reach', null, { mc: 1 }],
  ['430', 'Sheeja Abraham', 'Manager, research centre', 'both', 'Close to giving up, at work and at home', 'Pitched three big projects and got promoted', '3', { mc: 1 }],
  ['438', 'Sneha AR', 'Product trainer', 'both back', 'A single mother in a job that wore her out', 'Took two months for family, then chose her path', null],
  ['452', 'Dr. Khushboo Srivastava', 'PhD, food science', 'back', 'A 10-year career gap and no confidence', 'Confidence back, and a goal of her own', '10 yrs'],
  ['148', 'Sujata Patnaik', 'Founder, WORST Experiencz', 'back start', 'On a career break when the pandemic hit', 'Started her own talk show', null],
  ['137', 'Dr. Sreeveni', 'Image specialist and author', 'brand back', 'Restarted her career, but nobody saw her', 'Now trains new Iron Lady batches', null],
  ['123', 'Captain Asha Alagappa', 'Defence business leader', 'politics board', 'Worn down by politics at office and at home', 'Takes her own big decisions, and advises boards', null, { v: 'D6pObXWFuQY', t: '1 min' }],
  ['149', 'Sharmila Gorde', 'HR leader', 'presence politics', 'Easily bullied, never proud of her experience', 'Told her boss her 3-year plan. He backs her', null, { v: 'u7AKnosNlMQ', t: '1 min' }],
  ['150', 'Swarnalata', 'Pharma product developer', 'board presence', 'Had a goal, but no idea how to reach it', 'Moving up to a senior role without even asking', null, { mc: 1 }],
  ['446', 'Ashwini Jadhav', 'Quality specialist, pharma', 'pay', 'Believed hard work alone would be rewarded', 'Got her work seen, and spoke to her bosses directly', null, { mc: 1, v: '8b_kQJWyBds', t: '1 min' }],
  ['422', 'Juthika Mondal', 'Counsellor and storyteller', 'brand presence', 'Never comfortable talking about her work', 'A business storyteller whose opinion people seek', null, { mc: 1 }],
  ['424', 'Sneha Amand', 'Quality specialist, Amazon', 'presence', 'Held back by a fear of failing', 'Awarded as a top performer', 'Top'],
  ['154', 'Suma Ail', 'Corporate communications', 'politics', 'Trouble with her boss in a new job', 'Interview calls coming in, and hope back', null, { mc: 1 }],
  ['144', 'Vinath Hegde', 'Customer experience specialist', 'start presence', 'Afraid to ask anyone for business', 'Asked, and won a year-long contract', '1 yr'],
  ['147', 'Shalini Sahay', 'Founder, Gyan Deesha', 'brand presence', 'Too shy to talk about her NGO', 'Now invited by well-known institutions', null],
  ['451', 'Dr. Premalatha PV', 'Obstetrician and gynaecologist', 'brand start', 'Found it hard to build a brand of her own', 'Better known in her city, and writing a book', null],
  ['454', 'Saima Khan', 'Overseas education consultant', 'start', 'A small city in UP, and little confidence', 'Recruits students from other countries too', null],
  ['442', 'Geetha Kadava', 'Founder, Little-WISE Club', 'start', 'Collected plastic waste with her 11-year-old', 'More schools joined: one ton collected', '1 ton'],
  ['444', 'Dr. Anindya', 'Eye specialist', 'start', 'Joined to see if anyone really understood', 'Started a trust for health and education', null, { mc: 1 }],
  ['423', 'Vaidehi Rajsekhar', 'Psychologist, Esprite Foundation', 'start both', 'Short on focus and energy after a hard year', 'A clear plan to brand and grow her work', null],
  ['431', 'Nivedita Parulekar', 'Pharma strategist', 'pay', '5 years without a raise', 'A new outlook, and a big goal in sight', null],
  ['420', 'Sheeba', 'Technical officer', 'presence', 'Had forgotten her own ambition', 'Visible at work, and helped her sister get a job', null],
  ['138', 'Meenakshi Verma', 'Mental health strategist', 'politics', 'A professor copied her work. She complained', 'Aims to change 10,000 lives by 2027', null],
  ['156', 'Dr. Shalini Sinha', 'Director, business school', 'both', 'Long hours and no time for herself', 'At 56, more energy than she has had in years', '56', { mc: 1 }],
  ['157', 'Lalitha Rani', 'L&D manager', 'both', 'A single parent who had put herself last', 'Put herself first, and 17 people followed her', '17'],
  ['152', 'Dr. Swati KC', 'Cancer immunologist and author', 'both', 'Her own wellbeing always came last', 'Now keeps daily rituals of her own', null],
];

const PHOTOS = {
  123: require('../../assets/il/stories/women/123.webp'),
  125: require('../../assets/il/stories/women/125.webp'),
  126: require('../../assets/il/stories/women/126.webp'),
  128: require('../../assets/il/stories/women/128.webp'),
  137: require('../../assets/il/stories/women/137.webp'),
  138: require('../../assets/il/stories/women/138.webp'),
  140: require('../../assets/il/stories/women/140.webp'),
  145: require('../../assets/il/stories/women/145.webp'),
  148: require('../../assets/il/stories/women/148.webp'),
  149: require('../../assets/il/stories/women/149.webp'),
  150: require('../../assets/il/stories/women/150.webp'),
  153: require('../../assets/il/stories/women/153.webp'),
  155: require('../../assets/il/stories/women/155.webp'),
  418: require('../../assets/il/stories/women/418.webp'),
  422: require('../../assets/il/stories/women/422.webp'),
  424: require('../../assets/il/stories/women/424.webp'),
  425: require('../../assets/il/stories/women/425.webp'),
  427: require('../../assets/il/stories/women/427.webp'),
  428: require('../../assets/il/stories/women/428.webp'),
  429: require('../../assets/il/stories/women/429.webp'),
  430: require('../../assets/il/stories/women/430.webp'),
  431: require('../../assets/il/stories/women/431.webp'),
  432: require('../../assets/il/stories/women/432.webp'),
  433: require('../../assets/il/stories/women/433.webp'),
  434: require('../../assets/il/stories/women/434.webp'),
  437: require('../../assets/il/stories/women/437.webp'),
  438: require('../../assets/il/stories/women/438.webp'),
  440: require('../../assets/il/stories/women/440.webp'),
  441: require('../../assets/il/stories/women/441.webp'),
  442: require('../../assets/il/stories/women/442.webp'),
  443: require('../../assets/il/stories/women/443.webp'),
  444: require('../../assets/il/stories/women/444.webp'),
  445: require('../../assets/il/stories/women/445.webp'),
  446: require('../../assets/il/stories/women/446.webp'),
  447: require('../../assets/il/stories/women/447.webp'),
  448: require('../../assets/il/stories/women/448.webp'),
  449: require('../../assets/il/stories/women/449.webp'),
  450: require('../../assets/il/stories/women/450.webp'),
  451: require('../../assets/il/stories/women/451.webp'),
  452: require('../../assets/il/stories/women/452.webp'),
  453: require('../../assets/il/stories/women/453.webp'),
  454: require('../../assets/il/stories/women/454.webp'),
  455: require('../../assets/il/stories/women/455.webp'),
  456: require('../../assets/il/stories/women/456.webp'),
  457: require('../../assets/il/stories/women/457.webp'),
  458: require('../../assets/il/stories/women/458.webp'),
  460: require('../../assets/il/stories/women/460.webp'),
  2674: require('../../assets/il/stories/women/2674.webp'),
  charu: require('../../assets/il/stories/women/charu.webp'),
  eunice: require('../../assets/il/stories/women/eunice.webp'),
  karishma: require('../../assets/il/stories/women/karishma.webp'),
  mohini: require('../../assets/il/stories/women/mohini.webp'),
  'neha-agarwal': require('../../assets/il/stories/women/neha-agarwal.webp'),
  nidhi: require('../../assets/il/stories/women/nidhi.webp'),
  padmashri: require('../../assets/il/stories/women/padmashri.webp'),
  pallavi: require('../../assets/il/stories/women/pallavi.webp'),
  paramjit: require('../../assets/il/stories/women/paramjit.webp'),
  priyanka: require('../../assets/il/stories/women/priyanka.webp'),
  rekha: require('../../assets/il/stories/women/rekha.webp'),
  shilpa: require('../../assets/il/stories/women/shilpa.webp'),
  sunita: require('../../assets/il/stories/women/sunita.webp'),
};

/** Cut-out portraits (the woman without her background); ratio = width / height. */
export const CUTS = {
  lakshmi: { img: require('../../assets/il/stories/lakshmi.webp'), ratio: 1.212 },
  gunjan: { img: require('../../assets/il/stories/gunjan.webp'), ratio: 0.831 },
  buvaneswari: { img: require('../../assets/il/stories/buvaneswari.webp'), ratio: 0.927 },
  swapna: { img: require('../../assets/il/stories/swapna.webp'), ratio: 0.809 },
  nazra: { img: require('../../assets/il/stories/nazra.webp'), ratio: 1.353 },
  rajeshwari: { img: require('../../assets/il/stories/rajeshwari.webp'), ratio: 1.022 },
  renimol: { img: require('../../assets/il/stories/renimol.webp'), ratio: 1.253 },
  rajgeetha: { img: require('../../assets/il/stories/rajgeetha.webp'), ratio: 1.051 },
  malini: { img: require('../../assets/il/stories/malini.webp'), ratio: 0.944 },
  prabhjot: { img: require('../../assets/il/stories/prabhjot.webp'), ratio: 1.224 },
  458: { img: require('../../assets/il/stories/lisa.webp'), ratio: 1.022 },
};

/**
 * Which programme each woman took. On iamironlady.com every written story is filed under its
 * programme: these are the ones filed under 100 Board Members (two of them under LEP as well), all
 * the others are LEP. The named ones tell it in their own video or its description. `mc` (the
 * Masterclass) is a woman whose own story says she began there.
 */
const BOARD = ['2674', '457', '444', '440', '432', '418', '151', '150', '421', '140'];
const BOTH = ['421', '140'];
const FROM_VIDEO = {
  lakshmi: ['100bm'],
  rekha: ['lep', '100bm', 'mbw'],
  paramjit: ['lep', '100bm'],
  malini: ['lep', '100bm', 'mbw'],
  buvaneswari: ['lep'],
  'neha-agarwal': ['mc'],
};
function programsOf(id, mc) {
  const list = FROM_VIDEO[id] || (/^\d+$/.test(id) ? (BOARD.includes(id) ? (BOTH.includes(id) ? ['lep', '100bm'] : ['100bm']) : ['lep']) : []);
  return mc && !list.includes('mc') ? ['mc', ...list] : list;
}

/** Keeps a figure and its unit on one line: ₹1 crore, $4 million, 100% hike. */
const keep = (s) => s.replace(/([₹$][\d.,]+) (?=crore|lakh|million)/g, '$1\u00A0').replace(/(\d%) (?=hike|more)/g, '$1\u00A0');

export const WOMEN = ROWS.map(([id, name, role, topics, before, after, big, more = {}]) => ({
  id,
  name,
  role,
  topics: topics.split(' '),
  before: keep(before),
  after: keep(after),
  big: big || null,
  photo: PHOTOS[id] || null,
  cut: CUTS[id] || null,
  mc: !!more.mc,
  programs: programsOf(id, more.mc),
  videoUrl: more.v ? yt(more.v) : null,
  time: more.t || null,
  about: keep(ABOUT[id] || ''),
  linkedin: LINKEDIN[id] || null,
}));

export const firstName = (name) => name.replace(/^(Dr\.?|Captain|Lt Col)\s+/i, '').split(' ')[0];

const BY_ID = Object.fromEntries(WOMEN.map((w) => [w.id, w]));
export const womanById = (id) => BY_ID[id] || null;

/** "Explore by topic": the topic, and the thought a woman stuck there has. */
export const STORY_TOPICS = [
  { id: 'pay', title: 'Negotiation & pay', thought: 'I work hard. My pay doesn’t show it.', tone: 'red', faces: ['457', '458', '448'] },
  { id: 'presence', title: 'Executive presence', thought: 'I know the answer. I still stay quiet.', tone: 'teal', faces: ['425', '434', '432'] },
  { id: 'back', title: 'Career comeback', thought: 'I took a break. Is it too late?', tone: 'pink', faces: ['429', '155', '452'] },
  { id: 'politics', title: 'Office politics', thought: 'Someone else gets the credit.', tone: 'deep', faces: ['428', '2674', '450'] },
  { id: 'both', title: 'Maximise, not balance', thought: 'Home or career. Why must I choose?', tone: 'red', faces: ['441', '427', 'karishma'] },
  { id: 'brand', title: 'Personal brand & LinkedIn', thought: 'Nobody outside my team knows me.', tone: 'pink', faces: ['449', '447', '460'] },
  { id: 'start', title: 'Starting up', thought: 'I want something of my own.', tone: 'teal', faces: ['140', '126', '443'] },
  { id: 'board', title: 'Board readiness', thought: 'I’m ready for the top table.', tone: 'deep', faces: ['nidhi', 'rekha', 'paramjit'] },
];

// A clear result and a face first; otherwise the order they are written in above.
const strength = (w) => (w.big ? 1 : 0) + (w.cut || w.photo ? 1 : 0);

/** A programme's women as a "topic" of their own: 'p:lep'. Her clearest results come first. */
const PROGRAM_TOPICS = [
  { id: 'p:mc', title: 'Began with the Masterclass', thought: 'It began with two evenings.', first: ['458', '457', '449', '155', 'neha-agarwal', '433', '430'] },
  { id: 'p:lep', title: 'LEP women', thought: 'One month. Then everything moved.', first: ['429', '448', 'buvaneswari', '428', '427', '425', 'paramjit', '128'] },
  { id: 'p:100bm', title: '100 Board Members women', thought: 'There is a chair with my name on it.', first: ['457', 'rekha', '440', '2674', '432', '444', '150', 'lakshmi'] },
  { id: 'p:mbw', title: 'MBW women', thought: 'I came for the top job.', first: ['rekha', 'malini'] },
];
export const topicById = (id) => STORY_TOPICS.find((t) => t.id === id) || PROGRAM_TOPICS.find((t) => t.id === id) || null;

/** The women for one topic ('all' for everyone, 'p:lep' for a programme): those for whom it is the main theme first, then the fullest stories. */
export function womenFor(topic) {
  if (!topic || topic === 'all') return WOMEN;
  if (topic.startsWith('p:')) {
    const first = topicById(topic)?.first || [];
    const rank = (w) => (first.includes(w.id) ? first.length - first.indexOf(w.id) : 0);
    return WOMEN.filter((w) => w.programs.includes(topic.slice(2))).sort((a, b) => rank(b) - rank(a) || strength(b) - strength(a));
  }
  return WOMEN.filter((w) => w.topics.includes(topic)).sort(
    (a, b) => Number(b.topics[0] === topic) - Number(a.topics[0] === topic) || strength(b) - strength(a)
  );
}

/** "Must try": what to do, and a woman who credits that very habit in her own story. */
export const DRILL_PROOF = {
  pitch: {
    task: 'Say who you are in 60 seconds. No apology.',
    who: '429',
    line: 'Rasika prepared a pitch for her salary talk. She returned from a 3-year break with a 100% hike.',
  },
  silence: {
    task: 'Say your number. Then stop talking.',
    who: '457',
    line: 'Vibhooti was offered a 90% hike. She kept her number high, and got 150%.',
  },
  mirror: {
    task: 'Three honest questions about your day.',
    who: '450',
    line: 'Arifa had never asked for a raise. With daily mirror work, she learned to speak up.',
  },
  journal: {
    task: 'One win. One thing to drop. One move for tomorrow.',
    who: '425',
    line: 'Manasi wrote down what went right every day. She now works at a Big 4 firm.',
  },
  pose: {
    task: 'Take your space before you enter the room.',
    who: '149',
    line: 'Sharmila changed her body language, then told her boss her three-year plan. He backs her.',
  },
};
