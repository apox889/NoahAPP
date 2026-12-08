export interface SleepPhase {
  id: string;
  phaseLabel: string;
  title: string;
  subtitle: string;
  items: {
    id: string;
    label: string;
    detail: string;
  }[];
}

export const SLEEP_TRANSITION_PHASES: SleepPhase[] = [
  {
    id: 'days-1-3',
    phaseLabel: 'Days 1–3',
    title: 'Separate Feed from Sleep',
    subtitle: 'Break the feed-to-sleep association gently without leaving baby alone',
    items: [
      {
        id: 'd1_3_feed_early',
        label: 'Mom feeds 20–30 mins before sleep with lights dim',
        detail: 'Finish the breast or bottle feed before baby drifts fully asleep.',
      },
      {
        id: 'd1_3_dad_takeover',
        label: 'Dad takes over with side-lying cuddle, patting & shushing',
        detail: 'Rhythmic bottom or back patting with steady "shhh" on the bed.',
      },
      {
        id: 'd1_3_mom_step_out',
        label: 'Mom leaves the room during settle window',
        detail: 'Prevents rooting cues for milk so baby learns to settle with Dad.',
      },
    ],
  },
  {
    id: 'days-4-7',
    phaseLabel: 'Days 4–7',
    title: 'Bed-Sharing Pat & Settle',
    subtitle: 'Transition from rocking/holding to settling calmly on the shared mattress',
    items: [
      {
        id: 'd4_7_drowsy_bed',
        label: 'Place baby calm and drowsy on the shared bed',
        detail: 'Aim for relaxed eyelids and slow breathing before laying down.',
      },
      {
        id: 'd4_7_warm_hand',
        label: 'Lie beside baby with warm hand on chest or hips',
        detail: 'Keep calm breathing and gentle, steady pressure until deep sleep.',
      },
      {
        id: 'd4_7_scent_shirt',
        label: "Place Mom's worn t-shirt nearby for scent comfort",
        detail: 'Keep safely away from baby’s face while giving familiar comfort.',
      },
    ],
  },
  {
    id: 'days-8-10',
    phaseLabel: 'Days 8–10',
    title: 'Solo Office-Day Nap Drills',
    subtitle: 'Full daytime nap confidence when Dad is managing solo',
    items: [
      {
        id: 'd8_10_paced_bottle',
        label: 'Paced expressed bottle feeding 25 mins before nap',
        detail: 'Hold bottle horizontal so baby controls flow and avoids gulping air.',
      },
      {
        id: 'd8_10_sleep_cave',
        label: 'Dark room + continuous white noise (~50 dB)',
        detail: 'Block daylight cracks and run steady pink/white noise.',
      },
      {
        id: 'd8_10_wake_windows',
        label: 'Follow 2h–2h 15m wake windows (1h 45m after catnaps)',
        detail: 'Use the Sticky Live Status timer above so baby is never overtired.',
      },
    ],
  },
];

export const CATNAP_BRIDGE_STEPS = [
  'Watch the live nap timer — slip onto the bed quietly between minute 18 and 25 before eyes fully open.',
  'Place a warm, steady hand on baby’s chest or hips as soon as you see stirring, twitching, or a sigh.',
  'Gently rock hips side-to-side with soft rhythmic "shhh" to bridge into sleep cycle #2 (aiming for 60–90 mins).',
  'Stay calm for 5–8 minutes until breathing deepens again before sneaking back up.',
];

export const SAMPLE_6M_SCHEDULE = [
  { time: '7:00 AM', block: 'Wake + Feed 1', note: 'Bright daylight, morning feed + diaper' },
  { time: '9:15 AM', block: 'Nap 1 (2h 15m WW)', note: 'Target 60–90m (bridge at min 20 if stirring)' },
  { time: '10:30 AM', block: 'Wake + Feed 2 + Play', note: 'Tummy time, solids practice ~30m after milk' },
  { time: '12:45 PM', block: 'Nap 2 (2h 15m WW)', note: 'Dark room + white noise; side-lying settle' },
  { time: '2:15 PM', block: 'Wake + Feed 3 + Play', note: 'Afternoon walk or sensory play' },
  { time: '4:30 PM', block: 'Nap 3 Catnap (30–40m)', note: 'Short bridge nap to protect 7:30 PM bedtime' },
  { time: '5:10 PM', block: 'Wake + Feed 4 + Bath', note: 'Calm play, warm bath, massage, dim lights' },
  { time: '7:00 PM', block: 'Bedtime Feed + Settle', note: 'Feed 20–30m before sleep; bed-sharing settle' },
];
