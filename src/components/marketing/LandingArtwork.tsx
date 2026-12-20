import Image from 'next/image';
import styles from '@/app/landing.module.css';

const assets = '/images/figma/landing-review/';

/** Decorative product snapshots from Figma 1082:37425 and 1082:37469. */
export function TimelineMockup({ kind }: { kind: 'planner' | 'tracker' }) {
  if (kind === 'planner') return <div className={styles.plannerMock} aria-label="Planner preview">
    <header><strong>Today · Tue 24</strong><span>2 of 4 done</span></header>
    {['Morning check-in', 'Finish the proposal', 'Gym — legs day', 'Evening wind-down'].map((label, i) => <div key={label} className={styles.plannerTask}>
      <span className={styles.mockCheckbox} data-done={i < 2}>{i < 2 ? '✓' : ''}</span>
      <span className={i < 2 ? styles.mockCompleted : ''}>{label}</span>
      {(i === 1 || i === 2) && <small>Added by coach</small>}<time>{['7:00', '9:00', '18:00', '21:00'][i]}</time>
    </div>)}
  </div>;
  return <div className={styles.trackerMock} aria-label="Weekly tracker preview">
    <header><strong>This week</strong><span>🔥 21-day streak</span></header>
    {['Morning check-in', 'Workout', 'Read 20 min', 'Sleep by 11'].map((label, row) => <div key={label} className={styles.trackerHabit}>
      <span>{label}</span><div>{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, i) => <i key={i} data-done={i < [6, 4, 5, 4][row]}>{day}</i>)}</div>
    </div>)}
  </div>;
}

/** Original exported vector layers, positioned in the 1200×420 Figma group. */
export function SummitArtwork() {
  const layers = [
    ['0655300b29f3286f.svg', 600, 130, 600, 290],
    ['369dafe33cb779e6.svg', 660, 175, 540, 245],
    ['57f476cba29bd5eb.svg', 698.5, 130.5, 303, 263],
    ['c7e9bee4ba52136c.svg', 692, 384, 16, 16],
    ['f6a5d5e91f578e09.svg', 853, 293, 14, 14],
    ['5955986c20e11345.svg', 953, 203, 14, 14],
    ['b4c7b85e82da91eb.svg', 998.5, 82.5, 3, 51],
    ['269a2c296422d81c.svg', 1002, 86, 38, 24],
    ['789e8720f99c88b1.svg', 616, 378, 64, 28],
    ['ddfc8830dc09b3fa.svg', 876, 272, 64, 28],
    ['76119063eac98bae.svg', 976, 182, 72, 28],
  ] as const;
  return <div className={styles.summitArt} aria-hidden="true">
    {layers.map(([file, x, y, w, h]) => <Image key={file} src={assets + file} alt="" width={w} height={h} style={{ left: `${x / 12}%`, top: `${y / 4.2}%`, width: `${w / 12}%`, height: `${h / 4.2}%` }} />)}
    <span style={{ left: '52.67%', top: '91.43%' }}>Day 1</span>
    <span style={{ left: '74.25%', top: '66.19%' }}>Day 7</span>
    <span style={{ left: '82.54%', top: '44.76%' }}>Day 30</span>
  </div>;
}

export function CoachChatShowcase() {
  const messages = [
    ['You', 'I said I’d go to the gym today, but I really don’t feel like it.'],
    ['Coach', 'Here’s the truth. Motivation isn’t always gonna be there, and right now your brain is trying to negotiate its way out of a commitment you made to yourself.'],
    ['You', 'Yeah. I keep telling myself I’ll go tomorrow.'],
    ['Coach', 'That’s exactly when you have to step up and show yourself who’s in charge. Your mind or your excuses? What’s it going to be? Are you going to get in there and prove to yourself you’re not controlled by your feelings?'],
  ];
  return <section className={styles.showcaseSection}>
    <span className={styles.eyebrow}>COACH CHAT</span>
    <h2>When you don’t feel like it.<br /><span>Coach does.</span></h2>
    <div className={styles.showcaseRow}>
      <div className={styles.chatExample} aria-label="Example coaching conversation">
        <header><span>C</span><strong>Coach</strong></header>
        {messages.map(([speaker, message], i) => <div key={i} className={styles.exampleBubble} data-speaker={speaker}><small>{speaker}</small><p>{message}</p></div>)}
      </div>
      <div className={styles.showcaseArtwork}>
        <Image src={assets + '57fee4d536643721.png'} alt="A man tying his running shoes" width={1440} height={995} unoptimized />
      </div>
    </div>
  </section>;
}
