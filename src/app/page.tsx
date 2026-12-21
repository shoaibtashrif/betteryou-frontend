import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { BetterYouMark } from '@/components/V3AuthVisual';
import {
  V3PricingSection,
  V3GoalPickerSection,
  V3FaqSection,
} from '@/components/marketing/V3LandingInteractive';
import styles from './landing.module.css';
import HeroPhonePreview from '@/components/marketing/HeroPhonePreview';
import HeroMotionControls from '@/components/marketing/HeroMotionControls';
import { TimelineMockup, SummitArtwork, CoachChatShowcase } from '@/components/marketing/LandingArtwork';

export const metadata: Metadata = {
  title: 'BetterYou — Become the best version of yourself',
  description:
    'BetterYou is an AI coach that remembers your goals, plans your day, and calls you when it counts. Discipline stops being a mood and becomes a habit.',
};

type TimelineIconType = 'sun' | 'laptop' | 'phone' | 'gym' | 'moon';

const TIMELINE_CARDS: Array<{
  time: string;
  title: string;
  quote: string;
  icon: TimelineIconType;
  image: string | null;
  mockup?: 'planner' | 'tracker';
}> = [
  {
    time: '7:00 AM',
    title: 'Morning check-in',
    quote: '“Morning! What would make today feel like a win?”',
    icon: 'sun',
    image: '/images/betteryou/day-morning.png',
  },
  {
    time: '9:00 AM',
    title: 'Planner',
    quote: '“Proposal at 10, gym at 6 — added to your planner.”',
    icon: 'laptop',
    image: null, mockup: 'planner',
  },
  {
    time: '11:00 AM',
    title: 'Quick call',
    quote: '“Hey, two hours in — how’s it going?”',
    icon: 'phone',
    image: '/images/betteryou/day-call.png',
  },
  {
    time: '5:45 PM',
    title: 'Tracker',
    quote: '“Workout logged. 4 of 5 this week — keep the streak.”',
    icon: 'gym',
    image: null, mockup: 'tracker',
  },
  {
    time: '9:00 PM',
    title: 'Evening review',
    quote: '“You did everything you planned. Proud of you — rest well.”',
    icon: 'moon',
    image: null,
  },
];

function TimelineBadgeIcon({ type }: { type: TimelineIconType }) {
  switch (type) {
    case 'sun':
      return (
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M8 2.5v1.6M3.8 4.6l1.1 1.1M12.2 4.6l-1.1 1.1M2.5 11.5h11M4.5 11.5a3.5 3.5 0 017 0" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'laptop':
      return (
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <circle cx="8" cy="8" r="5" stroke="currentColor" strokeWidth="1.5" />
          <path d="M8 5.2V8l2 1.3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'phone':
      return (
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M4.3 3.2h2.1l1 2.6-1.3 1a7.2 7.2 0 003.1 3.1l1-1.3 2.6 1v2.1a1.2 1.2 0 01-1.3 1.2A9.7 9.7 0 013.1 4.5a1.2 1.2 0 011.2-1.3z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
        </svg>
      );
    case 'gym':
      return (
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M2.5 8h11M4.5 5.4v5.2M11.5 5.4v5.2M3 6.5v3M13 6.5v3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'moon':
      return (
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M12.3 9.7A5 5 0 016.3 3.7a5.1 5.1 0 106 6z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
        </svg>
      );
  }
}

const IN_YOUR_CORNER = [
  {
    title: 'Hard days',
    body: "When it's heavy, BetterYou listens first and helps you take one small step.",
    image: '/images/betteryou/corner-hard-days.png',
  },
  {
    title: 'Grief',
    body: 'Loss changes everything. Your coach goes at your pace.',
    image: '/images/betteryou/corner-grief.png',
  },
  {
    title: 'Your wins',
    body: 'And when you win, big or small, BetterYou is the first to say it.',
    image: '/images/betteryou/corner-wins.png',
  },
];

const SCHEDULED_CALL_SLOTS = [
  { time: '7:00 AM', label: 'Morning plan' },
  { time: '12:30 PM', label: 'Check-in' },
  { time: '9:00 PM', label: 'Evening review' },
];

const TESTIMONIALS = [
  {
    quote: "I've tried every habit app. BetterYou is the first one that actually calls me out — kindly. Six weeks, zero missed workouts.",
    initials: 'MR',
    name: 'Maya R.',
    role: 'NURSE · NIGHT SHIFTS',
  },
  {
    quote: 'The morning check-in changed my whole day. I plan in two minutes and do the important thing first.',
    initials: 'DK',
    name: 'Daniel K.',
    role: 'FREELANCE DESIGNER',
  },
  {
    quote: "On a rough week it didn't just push me — it listened. That's what kept me going with my goals.",
    initials: 'SA',
    name: 'Sara A.',
    role: 'GRADUATE STUDENT',
  },
];

export default function Home() {
  return (
    <main className={styles.page}>
      {/* Top Floating Nav matching Figma 1440px */}
      <header className={styles.header}>
        <nav className={styles.nav} aria-label="Main navigation">
          <Link href="/" className={styles.brand} data-hero-motion="776:30704">
            <BetterYouMark size={28} />
            <span>BetterYou</span>
          </Link>

          <div className={styles.navPill} data-hero-motion="776:30713">
            <a href="#top" className={styles.navPillActive}>Home</a>
            <a href="#features">Features</a>
            <a href="#coach">Coach</a>
            <a href="#pricing">Pricing</a>
          </div>

          <div className={styles.navRight}>
            <Link href="/register" className={styles.ceruleanBtnSm} data-hero-motion="776:30728">
              Start your trial →
            </Link>
          </div>
        </nav>
      </header>

      {/* Hero Section */}
      <section className={styles.hero} id="top">
        <div className={styles.heroMountainBg} aria-hidden="true">
          <Image src="/images/figma/landing-hero.png" alt="" fill priority sizes="100vw" />
        </div>

        <div className={styles.heroInner}>
          <div className={styles.heroCopy}>
            <span className={styles.heroEyebrow} data-hero-motion="776:30739">
              COACHING BUILDS THE FUTURE
            </span>
            <h1 data-hero-motion="776:30746">
              Become the<br />best version<br />of yourself.
            </h1>
            <p className={styles.heroLead} data-hero-motion="776:30753">
              BetterYou is an AI coach that remembers your goals, plans your day and calls you when it counts.
            </p>
            <div className={styles.heroActions} data-hero-motion="776:30760">
              <Link href="/register" className={styles.ceruleanBtn}>
                Sign up now →
              </Link>
            </div>
          </div>

          <div className={styles.heroPhoneWrap} data-hero-motion="776:30770">
            <HeroPhonePreview />
          </div>
        </div>
        <HeroMotionControls />
      </section>

      {/* Brand Statement / Manifesto */}
      <section className={styles.manifestoSection}>
        <div className={styles.manifestoInner}>
          <div className={styles.manifestoDivider}>
            <span>THE IDEA</span>
            <a href="#features" className={styles.manifestoLink}>
              HOW IT WORKS <span aria-hidden="true">↓</span>
            </a>
          </div>
          <div className={styles.manifestoMarkWrap} aria-hidden="true">
            <BetterYouMark size={40.5} />
          </div>
          <blockquote className={styles.manifestoQuote}>
            BetterYou is a coach that remembers — and knows when to push. It learns your goals, holds you to the plan
            you made, and checks in by voice when it matters. Discipline stops being a mood and becomes a habit.
          </blockquote>
        </div>
      </section>

      {/* Morning to Night Timeline */}
      <section className={styles.timelineSection} id="features">
        <div className={styles.timelineHeader}>
          <div>
            <span className={styles.eyebrow}>A DAY WITH BETTERYOU</span>
            <h2>
              Morning to night.
              <br />
              <span>Never on your own.</span>
            </h2>
          </div>
          <p>
            Your coach shows up through the day like a friend who keeps you honest — a plan in the morning, a quick call, your progress tracked and a calm wind-down at night.
          </p>
        </div>

        <div className={styles.timelineRailWrap} aria-hidden="true">
          <div className={styles.timelineRailLine} />
          <div className={styles.timelineRailDots}>
            {TIMELINE_CARDS.map((card) => (
              <div key={card.time} className={styles.timelineRailDotCell}>
                <span className={styles.timelineRailDot} />
              </div>
            ))}
          </div>
        </div>

        <div className={styles.timelineGrid}>
          {TIMELINE_CARDS.map((card) => (
            <article key={card.time} className={styles.timelineCard}>
              <span className={styles.timelineTime}>{card.time}</span>
              <div className={`${styles.timelineVisual} ${!card.image && !card.mockup ? styles.timelineVisualReview : ''}`}>
                {card.mockup ? <TimelineMockup kind={card.mockup} /> : card.image ? (
                  <Image
                    src="/images/figma/landing-review/d27ab85a96521ded.png"
                    className={card.icon === 'phone' ? styles.timelineCallArt : styles.timelineMorningArt}
                    alt={card.title}
                    fill
                    sizes="(max-width: 600px) 80vw, 240px"
                    unoptimized
                  />
                ) : (
                  <div className={styles.reviewRingWrap}>
                    <span className={styles.reviewRing}>Day 21</span>
                  </div>
                )}
                <span className={styles.timelineIcon}>
                  <TimelineBadgeIcon type={card.icon} />
                </span>
              </div>
              <strong>{card.title}</strong>
              <p>{card.quote}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Bento Grid: A coach that never forgets */}
      <section className={styles.bentoSection} id="coach">
        <span className={styles.eyebrow}>WHY IT WORKS</span>
        <h2>
          A coach that <span>never forgets.</span>
        </h2>
        <p className={styles.centerSub}>
          Most apps remind you. BetterYou remembers you — what you promised, what got in the way, and what works for you.
        </p>

        <div className={styles.bentoGrid}>
          <div className={styles.bentoCol}>
            <article className={styles.bentoCard}>
              <div className={styles.bentoCardTop}>
                <span className={styles.bentoIcon} aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
                    <circle cx="10" cy="10" r="6.5" stroke="currentColor" strokeWidth="1.5" />
                    <path d="M10 6.8v6.4M7.8 9.2h4.4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                </span>
                <span className={styles.bentoNum}>01</span>
              </div>
              <div className={styles.bentoCardCopy}>
                <h3>Remembers you</h3>
                <p>Goals, patterns, wins and the excuses you lean on. Memory you can view and edit anytime.</p>
              </div>
            </article>

            <article className={styles.bentoCard}>
              <div className={styles.bentoCardTop}>
                <span className={styles.bentoIcon} aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
                    <rect x="3.5" y="4.5" width="13" height="12" rx="2.5" stroke="currentColor" strokeWidth="1.5" />
                    <path d="M3.5 8.5h13M7 3v3M13 3v3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                </span>
                <span className={styles.bentoNum}>03</span>
              </div>
              <div className={styles.bentoCardCopy}>
                <h3>Plans with you</h3>
                <p>Top 3, today&apos;s focus and time blocks — set together every morning in two minutes.</p>
              </div>
            </article>
          </div>

          <article className={styles.bentoCenter}>
            <div className={styles.bentoCenterTopBrand}>
              <BetterYouMark size={24} />
              <span>BetterYou</span>
            </div>
            <div className={styles.bentoCenterMountainWrap} aria-hidden="true">
              <Image
                src="/images/figma/landing-review/487c3d37e2072991.svg"
                width={420}
                height={180}
                alt=""
                className={styles.dottedMountain}
              />
            </div>
            <div className={styles.bentoCenterBottomMark} aria-hidden="true">
              <BetterYouMark size={38} />
            </div>
          </article>

          <div className={styles.bentoCol}>
            <article className={`${styles.bentoCard} ${styles.bentoCardRight}`}>
              <div className={styles.bentoCardTop}>
                <span className={styles.bentoNum}>02</span>
                <span className={styles.bentoIcon} aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
                    <path d="M5.4 4h2.7l1.2 3.3-1.7 1.3a9.1 9.1 0 003.8 3.8l1.3-1.7 3.3 1.2v2.7a1.5 1.5 0 01-1.6 1.5A12.1 12.1 0 013.9 5.6 1.5 1.5 0 015.4 4z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                  </svg>
                </span>
              </div>
              <div className={styles.bentoCardCopy}>
                <h3>Calls you</h3>
                <p>Scheduled voice check-ins at 7:00 or whenever you choose. Missed calls are logged — honestly.</p>
              </div>
            </article>

            <article className={`${styles.bentoCard} ${styles.bentoCardRight}`}>
              <div className={styles.bentoCardTop}>
                <span className={styles.bentoNum}>04</span>
                <span className={styles.bentoIcon} aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
                    <path d="M3.5 14.5l4.2-4.2 3 3 5.8-6.3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M12.5 7h4v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </div>
              <div className={styles.bentoCardCopy}>
                <h3>Shows your real progress</h3>
                <p>Streaks, weekly rates and reviews that show what actually happened, not what you hoped.</p>
              </div>
            </article>
          </div>
        </div>
      </section>

      <CoachChatShowcase />

      {/* Every summit starts with one goal */}
      <section className={styles.summitOuter}>
        <div className={styles.summitBanner}>
          <div className={styles.summitCopy}>
            <span className={styles.eyebrow}>YOUR FIRST GOAL · FREE</span>
            <h2>
              Every summit starts
              <br />
              <span>with one goal.</span>
            </h2>
            <p>
              Set it today. BetterYou checks in, calls when it matters and walks every step to the top with you.
            </p>
            <div className={styles.summitActions}>
              <Link href="/register" className={styles.ceruleanBtn}>
                Accept your first goal →
              </Link>
              <a href="#features" className={styles.summitTextLink}>
                See how it works
              </a>
            </div>
          </div>

          <SummitArtwork />
        </div>
      </section>

      {/* Phone Accountability: Accountability calls. BetterYou calls you. */}
      <section className={styles.dawnSection}>
        <div className={styles.dawnCopy}>
          <span className={styles.eyebrow}>PHONE ACCOUNTABILITY</span>
          <h2>
            Accountability calls.
            <br />
            <span>BetterYou calls you.</span>
          </h2>
          <p>
            Pick the times. Your coach rings, asks how it went, and keeps you honest.
          </p>
          <div className={styles.scheduledCallsCard}>
            <span className={styles.scheduledCallsLabel}>SCHEDULED CALLS</span>
            <div className={styles.scheduledCallsList}>
              {SCHEDULED_CALL_SLOTS.map((slot) => (
                <div key={slot.time} className={styles.scheduledCallRow}>
                  <span className={styles.scheduledCallTime}><Image src="/images/figma/landing-review/e40cc80d21e23673.svg" width={16} height={16} alt="" /> {slot.time}</span>
                  <strong>{slot.label}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className={styles.dawnPhotoWrap}>
          <div className={styles.accountabilityVisualWrap}>
            <Image
              src="/images/figma/landing-review/d2b8f66f7099ec29.png"
              alt="Accountability call with BetterYou"
              width={680}
              height={680}
              sizes="(max-width: 960px) 100vw, 520px"
              className={styles.dawnPhoto}
              unoptimized
            />
            <div className={styles.accountabilityCallPill}>
              <span className={styles.accountabilityCallIcon} aria-hidden="true"><Image src="/images/figma/landing-review/13d0afe4220f2e20.svg" width={18} height={18} alt="" /></span>
              <div>
                <strong>BetterYou</strong>
                <small>Accountability call · 02:14</small>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Why BetterYou works — 3 Metric Cards */}
      <section className={styles.metricsSection}>
        <div className={styles.metricsIntro}>
          <span className={styles.eyebrow}>WHY BETTERYOU</span>
          <h2>Why BetterYou works.</h2>
          <Link href="/register" className={styles.metricsGhostBtn}>
            Start free →
          </Link>
        </div>
        <div className={styles.metricsGrid}>
          <article className={styles.metricCard}>
            <div className={styles.metricHead}>
              <small>Missed-call callback</small>
              <strong className={styles.metricMutedValue}>10 min</strong>
            </div>
            <div className={styles.metricChartSlot}>
              <div className={styles.miniBars} aria-hidden="true">
                <i style={{ height: '48%' }} />
                <i style={{ height: '72%' }} />
                <i style={{ height: '62%' }} />
                <i style={{ height: '94%' }} />
                <i className={styles.miniBarPeak} style={{ height: '38%' }} />
              </div>
            </div>
          </article>

          <article className={styles.metricCard}>
            <div className={styles.metricHead}>
              <small>Talk to your coach</small>
              <strong>24/7</strong>
              <p>Message BetterYou any time. Voice check-ins happen on the schedule you set.</p>
            </div>
            <div className={styles.metricChartSlot}>
              <Image
                src="/images/figma/landing-review/da469cdd168db3c9.svg"
                width={330}
                height={156}
                alt=""
                className={`${styles.metricIllustration} ${styles.metricAreaChart}`}
              />
            </div>
          </article>

          <article className={styles.metricCard}>
            <div className={styles.metricHead}>
              <small>Start on the Basic plan</small>
              <strong className={styles.metricSubtleValue}>$0</strong>
            </div>
            <div className={styles.metricChartSlot}>
              <Image
                src="/images/figma/landing-review/7a9606691b3e4e71.svg"
                width={220}
                height={150}
                alt=""
                className={styles.metricIllustration}
              />
            </div>
          </article>
        </div>
      </section>

      {/* Interactive Goal Picker */}
      <V3GoalPickerSection />

      {/* In Your Corner — 3 Illustrated Cards */}
      <section className={styles.cornerSection}>
        <div className={styles.cornerCenterHead}>
          <span className={styles.eyebrow}>SUPPORT FROM BETTERYOU</span>
          <h2>
            In your corner.
            <br />
            <span>Good days and hard ones.</span>
          </h2>
        </div>
        <div className={styles.cornerGrid}>
          {IN_YOUR_CORNER.map((item) => (
            <article key={item.title} className={styles.cornerCardBox}>
              <div className={styles.cornerImgWrap}>
                <Image
                  src="/images/figma/landing-review/707bbc227498a4e4.png"
                  data-art={item.title}
                  unoptimized
                  alt={item.title}
                  fill
                  sizes="(max-width: 960px) 100vw, 380px"
                  
                />
              </div>
              <div className={styles.cornerCardBody}>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </div>
            </article>
          ))}
        </div>
        <p className={styles.cornerDisclaimer}>
          BetterYou is a coach, not a therapist. In a crisis, contact your local emergency services.
        </p>
      </section>

      {/* Testimonials */}
      <section className={styles.testimonialsSection}>
        <span className={styles.eyebrow}>WHAT MEMBERS SAY · PREVIEW EXAMPLES</span>
        <h2>Real people. Real follow-through.</h2>
        <div className={styles.testimonialsGrid}>
          {[...TESTIMONIALS, TESTIMONIALS[0]].map((t, index) => (
            <blockquote key={index} className={styles.testimonialCard}>
              <div>
                <span className={styles.testimonialQuoteMark} aria-hidden="true">&ldquo;</span>
                <p>{t.quote}</p>
              </div>
              <footer>
                <Image className={styles.testimonialInitials} src={'/images/figma/landing-review/' + ['ca32cb9b7f8f03ae.png', '244f5890341e70b2.png', '9d99b67724353bb9.png'][index % 3]} alt="" width={40} height={40} />
                <div>
                  <strong>{t.name}</strong>
                  <small>{t.role}</small>
                </div>
              </footer>
            </blockquote>
          ))}
        </div>
      </section>

      <V3PricingSection />

      {/* Interactive FAQ */}
      <V3FaqSection />

      {/* Final CTA */}
      <section className={styles.finalCta}>
        <div className={styles.finalCtaInner}>
          <h2>
            Become the best
            <br />
            <span>version of yourself.</span>
          </h2>
          <p>Start free today. Set your first check-in whenever you&apos;re ready.</p>
          <div className={styles.finalCtaActions}>
            <Link href="/register" className={styles.sampleCallBtn}>
              <span>Hear a sample call</span>
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M4.3 3.2h2.1l1 2.6-1.3 1a7.2 7.2 0 003.1 3.1l1-1.3 2.6 1v2.1a1.2 1.2 0 01-1.3 1.2A9.7 9.7 0 013.1 4.5a1.2 1.2 0 011.2-1.3z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
              </svg>
            </Link>
          </div>
        </div>
        <div className={styles.finalCtaRidge} aria-hidden="true" />
      </section>

      {/* Footer */}
      <footer className={styles.footer}>
        <div className={styles.footerGrid}>
          <div className={styles.footerLinks}>
            <a href="#top">Home</a>
            <a href="#features">Product</a>
            <a href="#coach">Planner &amp; Tracker</a>
            <a href="#pricing">Pricing</a>
            <a href="#goals">Example goals</a>
          </div>
          <div className={styles.footerCenter}>
            <div className={styles.footerBrandLockup}>
              <BetterYouMark size={22} />
              <strong>BetterYou</strong>
            </div>
            <p>An AI coach that remembers — and knows when to push.</p>
            <Link href="/register" className={styles.footerStartBtn}>Start free</Link>
          </div>
          <div className={styles.footerContact}>
            <a href="mailto:support@betteryoucoach.com" className={styles.footerContactBtn}>Contact us</a>
            <small>support@betteryoucoach.com</small>
          </div>
        </div>
        <div className={styles.footerBottom}>
          <span>© 2026 BetterYou. All rights reserved.</span>
          <div>
            <Link href="/help">Terms</Link>
            <Link href="/help">Privacy</Link>
            <Link href="/help">Cookies</Link>
          </div>
        </div>
        <div className={styles.footerWatermark} aria-hidden="true">BetterYou</div>
      </footer>
    </main>
  );
}
