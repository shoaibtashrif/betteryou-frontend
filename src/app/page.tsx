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

export const metadata: Metadata = {
  title: 'BetterYou — Become the best version of yourself',
  description:
    'BetterYou is an AI coach that remembers your goals, plans your day, and calls you when it counts. Discipline stops being a mood and becomes a habit.',
};

const TIMELINE_CARDS = [
  {
    time: '7:00 AM',
    title: 'Morning check-in',
    quote: '"What makes today a win?"',
    accent: '#4A9BE0',
    icon: '☀',
    image: '/images/betteryou/day-morning.png',
  },
  {
    time: '9:00 AM',
    title: 'Deep work',
    quote: 'Phone in the other room. Focused 90m.',
    accent: '#2A9DBF',
    icon: '⚡',
    image: '/images/betteryou/day-deepwork.png',
  },
  {
    time: '12:00 PM',
    title: 'The call',
    quote: '"Two hours in. Still on track?"',
    accent: '#F05A3C',
    icon: '📞',
    image: '/images/betteryou/day-call.png',
  },
  {
    time: '5:30 PM',
    title: 'Gym goal',
    quote: '"Lacing up my shoes at 5:30 PM."',
    accent: '#22C55E',
    icon: '🏋',
    image: '/images/betteryou/day-gym.png',
  },
  {
    time: '9:00 PM',
    title: 'Evening review',
    quote: 'Top 3 done. Streak: 21 days.',
    accent: '#38BDF8',
    icon: '3/3',
    image: null,
  },
];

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

export default function Home() {
  return (
    <main className={styles.page}>
      {/* Top Floating Nav matching landing.png */}
      <header className={styles.header}>
        <nav className={styles.nav} aria-label="Main navigation">
          <Link href="/" className={styles.brand} data-hero-motion="776:30704">
            <BetterYouMark size={24} />
            <span>BetterYou</span>
          </Link>

          <div className={styles.navPill} data-hero-motion="776:30713">
            <a href="#top" className={styles.navPillActive}>Home</a>
            <a href="#features">Features</a>
            <a href="#coach">Coach</a>
            <a href="#pricing">Pricing</a>
          </div>

          <div className={styles.navRight}>
            <Link href="/login" className={styles.loginText}>Log in</Link>
            <Link href="/register" className={styles.ceruleanBtnSm} data-hero-motion="776:30728">Start your trial →</Link>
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
            <span className={styles.eyebrow} data-hero-motion="776:30739">COACHING BUILDS THE FUTURE</span>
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
              <Link href="/login" className={styles.ghostBtn}>
                Log in
              </Link>
            </div>
          </div>

          <div className={styles.heroPhoneWrap} data-hero-motion="776:30770">
            <HeroPhonePreview />
          </div>
        </div>
        <HeroMotionControls />
      </section>

      {/* Manifesto Statement */}
      <section className={styles.manifestoSection}>
        <div className={styles.manifestoDivider}>
          <span>THE IDEA</span>
          <span>HOW IT WORKS ↓</span>
        </div>
        <blockquote className={styles.manifestoQuote}>
          BetterYou is a coach that remembers — and knows when to push. It learns your goals, holds you to the plan
          you made, and checks in by voice when it matters. Discipline stops being a mood and becomes a habit.
        </blockquote>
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
            Your coach checks in five times a day — a morning plan, focus block, a call, your workout and an evening
            review. Small moments that add up to a day you&apos;re proud of.
          </p>
        </div>

        <div className={styles.timelineGrid}>
          {TIMELINE_CARDS.map((card, index) => (
            <article key={card.time} className={styles.timelineCard}>
              <span className={styles.timelineTime}>{card.time}</span>
              <div className={`${styles.timelineVisual} ${styles[`moment${index}`]}`}>
                {card.image ? <Image src={card.image} alt={card.title} fill sizes="(max-width: 600px) 80vw, 240px" style={{ objectFit: 'cover' }} /> : <span className={styles.reviewRing}>3/3</span>}
                <span className={styles.timelineIcon}>{card.icon}</span>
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
          Most apps remind you. BetterYou remembers you — what you promised, what gets in the way, and what works for you.
        </p>

        <div className={styles.bentoGrid}>
          <div className={styles.bentoCol}>
            <article className={styles.bentoCard}>
              <span className={styles.bentoIcon}>🧠</span>
              <h3>Remembers you</h3>
              <p>Every promise, goal, and obstacle stays linked in memory so you never start over.</p>
            </article>
            <article className={styles.bentoCard}>
              <span className={styles.bentoIcon}>📅</span>
              <h3>Plans with you</h3>
              <p>Top 3 daily priorities and time blocks built together every morning in two minutes.</p>
            </article>
          </div>

          <article className={styles.bentoCenter}>
            <div className={styles.bentoCenterBrand}>BetterYou</div>
            <BetterYouMark size={60} />
            <Image src="/images/figma/landing-dot-ridge.svg" width={400} height={150} alt="" className={styles.dottedMountain} />
            <p>One connected coaching intelligence across chat, voice calls, planner &amp; habits.</p>
          </article>

          <div className={styles.bentoCol}>
            <article className={styles.bentoCard}>
              <span className={styles.bentoIcon}>📞</span>
              <h3>Calls you</h3>
              <p>Scheduled voice check-ins at 7 AM or whenever you choose. Real-time conversation in seconds.</p>
            </article>
            <article className={styles.bentoCard}>
              <span className={styles.bentoIcon}>📈</span>
              <h3>Shows your real progress</h3>
              <p>21-day habit streaks and weekly reviews that turn daily discipline into visible momentum.</p>
            </article>
          </div>
        </div>
      </section>

      {/* Coach Chat Showcase: When you don't feel like it. Coach does. */}
      <section className={styles.showcaseSection}>
        <div className={styles.showcaseCard}>
          <Image
            src="/images/betteryou/landing-visual-01.png"
            alt="When you don't feel like it. Coach does."
            width={1200}
            height={780}
            sizes="(max-width: 960px) 100vw, 1120px"
            className={styles.showcaseImage}
          />
        </div>
      </section>

      {/* Every summit starts with one goal */}
      <section className={styles.summitBanner}>
        <div className={styles.summitCopy}>
          <span className={styles.eyebrow}>YOUR FIRST GOAL · FREE</span>
          <h2>
            Every summit starts
            <br />
            <span>with one goal.</span>
          </h2>
          <p>
            Set it today. BetterYou checks in, calls when it matters, and tracks every step to the top with you.
          </p>
          <div className={styles.heroActions}>
            <Link href="/register" className={styles.ceruleanBtn}>
              Accept your first goal →
            </Link>
            <a href="#features" className={styles.ghostBtn}>
              See how it works
            </a>
          </div>
        </div>
        <div className={styles.summitGraphic} aria-hidden="true">
          <svg viewBox="0 0 420 220" width="100%" height="100%">
            <path d="M20 200 L140 130 L215 155 L320 45 L400 200 Z" fill="rgba(74,155,224,0.16)" />
            <path d="M35 190 Q140 140 210 118 T320 45" fill="none" stroke="#7DD3FC" strokeWidth="2.5" strokeDasharray="5 5" />
            <circle cx="35" cy="190" r="5" fill="#4A9BE0" />
            <circle cx="195" cy="122" r="5" fill="#7DD3FC" />
            <circle cx="320" cy="45" r="6" fill="#FFFFFF" />
            <text x="45" y="196" fill="#94A3B8" fontSize="11">Day 1</text>
            <text x="205" y="118" fill="#CBD5E1" fontSize="11">Day 7</text>
            <text x="332" y="48" fill="#FFFFFF" fontSize="12" fontWeight="600">Day 30 ⚑</text>
          </svg>
        </div>
      </section>

      {/* Phone Accountability: Accountability calls. BetterYou calls you. (Figma 1082:35394) */}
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
                  <span className={styles.scheduledCallTime}>◷ {slot.time}</span>
                  <strong>{slot.label}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className={styles.dawnPhotoWrap}>
          <div className={styles.accountabilityVisualWrap}>
            <Image
              src="/images/betteryou/accountability-call-woman.png"
              alt="Accountability call with BetterYou"
              width={680}
              height={680}
              sizes="(max-width: 960px) 100vw, 520px"
              className={styles.dawnPhoto}
            />
            <div className={styles.accountabilityCallPill}>
              <span className={styles.accountabilityCallIcon} aria-hidden="true">📞</span>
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
          <Link href="/register" className={styles.ghostBtn}>
            Start free →
          </Link>
        </div>
        <div className={styles.metricsGrid}>
          <article className={styles.metricCard}>
            <small>Missed-call callback</small>
            <strong>10 min</strong>
            <div className={styles.miniBars} aria-hidden="true">
              <i style={{ height: '34%' }} />
              <i style={{ height: '52%' }} />
              <i style={{ height: '44%' }} />
              <i style={{ height: '72%' }} />
              <i style={{ height: '92%', background: '#4A9BE0' }} />
            </div>
          </article>
          <article className={styles.metricCard}>
            <small>Talk to your coach</small>
            <strong>24/7</strong>
            <p>Message BetterYou any time. Voice check-ins happen on the schedule you set.</p>
            <Image src="/images/figma/landing-area.svg" width={330} height={170} alt="" className={styles.metricIllustration} />
          </article>
          <article className={styles.metricCard}>
            <small>Start on the Basic plan</small>
            <strong>$0</strong>
            <p>Build your coaching profile, set your Top 3, and track habits free.</p>
            <Image src="/images/figma/landing-line.svg" width={220} height={150} alt="" className={styles.metricIllustration} />
          </article>
        </div>
      </section>

      {/* Interactive Goal Picker */}
      <V3GoalPickerSection />

      {/* In Your Corner — 3 Illustrated Cards (Figma 1082:35394) */}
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
                  src={item.image}
                  alt={item.title}
                  fill
                  sizes="(max-width: 960px) 100vw, 380px"
                  style={{ objectFit: 'cover' }}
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
        <span className={styles.eyebrow}>WHAT MEMBERS SAY</span>
        <h2>Real people. Real follow-through.</h2>
        <div className={styles.testimonialsGrid}>
          <blockquote>
            <p>&ldquo;I&apos;ve tried every habit app. BetterYou is the first one that actually calls me out — kindly. Six weeks, zero missed workouts.&rdquo;</p>
            <footer>
              <Image src="/images/betteryou/testimonial-avatar-01.png" alt="Maya R." width={40} height={40} className={styles.testimonialAvatar} />
              <div>
                <strong>Maya R.</strong>
                <small>NURSE · NIGHT SHIFTS</small>
              </div>
            </footer>
          </blockquote>
          <blockquote>
            <p>&ldquo;The morning check-in changed my whole day. I plan in two minutes and do the important thing first.&rdquo;</p>
            <footer>
              <Image src="/images/betteryou/testimonial-avatar-02.png" alt="Daniel K." width={40} height={40} className={styles.testimonialAvatar} />
              <div>
                <strong>Daniel K.</strong>
                <small>FREELANCE DESIGNER</small>
              </div>
            </footer>
          </blockquote>
          <blockquote>
            <p>&ldquo;On a rough week it didn&apos;t just push me — it listened. That&apos;s what kept me going with my goals.&rdquo;</p>
            <footer>
              <Image src="/images/betteryou/testimonial-avatar-03.png" alt="Sara A." width={40} height={40} className={styles.testimonialAvatar} />
              <div>
                <strong>Sara A.</strong>
                <small>GRADUATE STUDENT</small>
              </div>
            </footer>
          </blockquote>
        </div>
      </section>

      {/* Interactive Pricing */}
      <V3PricingSection />

      {/* Interactive FAQ */}
      <V3FaqSection />

      {/* Final CTA */}
      <section className={styles.finalCta}>
        <h2>
          Become the best
          <br />
          <span>version of yourself.</span>
        </h2>
        <p>Start free today. Set your first check-in whenever you&apos;re ready.</p>
        <div className={styles.heroActions} style={{ justifyContent: 'center' }}>
          <Link href="/register" className={styles.ceruleanBtn}>
            Start free today →
          </Link>
          <Link href="/login" className={styles.ghostBtn}>
            Log in
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className={styles.footer}>
        <div className={styles.footerGrid}>
          <div className={styles.footerLinks}>
            <a href="#top">Home</a>
            <a href="#features">Features</a>
            <a href="#coach">Planner &amp; Tracker</a>
            <a href="#pricing">Pricing</a>
          </div>
          <div className={styles.footerCenter}>
            <strong>BetterYou</strong>
            <p>An AI coach that remembers — and knows when to push.</p>
            <Link href="/register" className={styles.ceruleanBtnSm}>Start free</Link>
          </div>
          <div className={styles.footerContact}>
            <a href="mailto:support@betteryou.ai" className={styles.ghostBtn}>Contact us</a>
            <small>support@betteryou.ai</small>
          </div>
        </div>
        <div className={styles.footerBottom}>
          <span>© 2026 BetterYou. All rights reserved.</span>
          <div>
            <Link href="/login">Log in</Link>
            <Link href="/register">Sign up</Link>
            <Link href="/help">Help</Link>
          </div>
        </div>
        <div className={styles.footerWatermark} aria-hidden="true">BetterYou</div>
      </footer>
    </main>
  );
}
