'use client';

import { useState } from 'react';
import Link from 'next/link';
import styles from '@/app/landing.module.css';

interface GoalChip {
  id: string;
  label: string;
  sub: string;
  color: string;
  bg: string;
  icon: 'doc' | 'run' | 'phone' | 'book' | 'moon' | 'cook' | 'heart' | 'stretch' | 'coin' | 'sun' | 'globe' | 'date' | 'gym' | 'lang' | 'steps';
}

const GOAL_ROWS: GoalChip[][] = [
  [
    { id: 'proposal', label: 'Ship client proposal', sub: 'This week', color: '#60A5FA', bg: 'rgba(96,165,250,0.18)', icon: 'doc' },
    { id: 'run', label: '30-min run', sub: '21 days', color: '#34D399', bg: 'rgba(52,211,153,0.18)', icon: 'run' },
    { id: 'mom', label: 'Call mom every Sunday', sub: '', color: '#2A9DBF', bg: 'rgba(42,157,191,0.18)', icon: 'phone' },
    { id: 'read', label: 'Read 20 pages', sub: 'Daily', color: '#F59E0B', bg: 'rgba(245,158,11,0.18)', icon: 'book' },
    { id: 'sleep', label: 'Lights out by 11 PM', sub: 'Daily', color: '#A78BFA', bg: 'rgba(167,139,250,0.18)', icon: 'moon' },
  ],
  [
    { id: 'cook', label: 'Cook at home', sub: '4x a week', color: '#FB923C', bg: 'rgba(251,146,60,0.18)', icon: 'cook' },
    { id: 'mood', label: 'Mood check-in', sub: 'Daily', color: '#38BDF8', bg: 'rgba(56,189,248,0.18)', icon: 'heart' },
    { id: 'stretch', label: '10-min stretch', sub: 'Daily', color: '#2DD4BF', bg: 'rgba(45,212,191,0.18)', icon: 'stretch' },
    { id: 'save', label: 'Save $200', sub: 'This month', color: '#FBBF24', bg: 'rgba(251,191,36,0.18)', icon: 'coin' },
    { id: 'phonefree', label: 'Phone-free mornings', sub: 'Daily', color: '#818CF8', bg: 'rgba(129,140,248,0.18)', icon: 'sun' },
  ],
  [
    { id: 'portfolio', label: 'Portfolio site', sub: '2 weeks', color: '#60A5FA', bg: 'rgba(96,165,250,0.18)', icon: 'globe' },
    { id: 'date', label: 'Date night', sub: 'Fridays', color: '#F472B6', bg: 'rgba(244,114,182,0.18)', icon: 'date' },
    { id: 'gym', label: 'Gym 3x this week', sub: 'Mon · Wed · Fri', color: '#4ADE80', bg: 'rgba(74,222,128,0.18)', icon: 'gym' },
    { id: 'spanish', label: 'Learn 10 Spanish words', sub: 'Daily', color: '#FBBF24', bg: 'rgba(251,191,36,0.18)', icon: 'lang' },
    { id: 'steps', label: '10k steps', sub: 'Daily', color: '#34D399', bg: 'rgba(52,211,153,0.18)', icon: 'steps' },
  ],
];

function GoalIcon({ icon, active }: { icon: GoalChip['icon']; active: boolean }) {
  if (active) {
    return (
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path d="M3.5 8.2L6.6 11.3L12.8 4.8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  switch (icon) {
    case 'run':
    case 'steps':
      return (
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M8 2.5v11M4.5 6.5L8 3l3.5 3.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'phone':
      return (
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M4.2 3.2h2.2l1 2.7-1.4 1a7.4 7.4 0 003.1 3.1l1-1.4 2.7 1v2.2a1.2 1.2 0 01-1.3 1.2A9.8 9.8 0 013 4.5a1.2 1.2 0 011.2-1.3z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
        </svg>
      );
    case 'book':
    case 'lang':
      return (
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M3 3.5h4.2a1.8 1.8 0 011.8 1.8v7.2a1.5 1.5 0 00-1.5-1.5H3V3.5zM13 3.5H8.8A1.8 1.8 0 007 5.3v7.2A1.5 1.5 0 018.5 11H13V3.5z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
        </svg>
      );
    case 'moon':
      return (
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M12.3 9.8A5.2 5.2 0 016.2 3.7a5.3 5.3 0 106.1 6.1z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
        </svg>
      );
    case 'heart':
    case 'date':
      return (
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M8 13s-4.6-2.9-4.6-6.2A2.6 2.6 0 018 4.9a2.6 2.6 0 014.6 1.9C12.6 10.1 8 13 8 13z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
        </svg>
      );
    case 'coin':
      return (
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <circle cx="8" cy="8" r="5.2" stroke="currentColor" strokeWidth="1.4" />
          <path d="M8 5v6M6.5 6.8c0-.7.7-1.1 1.5-1.1s1.5.4 1.5 1.1-.7 1-1.5 1.2-1.5.5-1.5 1.2.7 1.1 1.5 1.1 1.5-.4 1.5-1.1" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      );
    case 'gym':
      return (
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M2.5 8h11M4.5 5.5v5M11.5 5.5v5M3 6.5v3M13 6.5v3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'sun':
      return (
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <circle cx="8" cy="8" r="2.6" stroke="currentColor" strokeWidth="1.4" />
          <path d="M8 2.2v1.6M8 12.2v1.6M2.2 8h1.6M12.2 8h1.6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <circle cx="8" cy="8" r="4.5" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="8" cy="8" r="1.5" fill="currentColor" />
        </svg>
      );
  }
}

const FAQS = [
  {
    q: 'Is BetterYou a real person?',
    a: 'No. BetterYou is an AI coach. It remembers your goals and context, plans with you in chat, and runs scheduled voice check-ins — available any hour, without judgement.',
  },
  {
    q: 'How do accountability calls work?',
    a: 'You pick the times that matter. When the time arrives, BetterYou calls you for a real-time voice check-in, asks how it went, and logs the outcome honestly.',
  },
  {
    q: 'What happens if I miss a call?',
    a: 'No guilt trips. BetterYou follows up with a missed-call callback or chat message, checks what got in the way, and helps you lock in the next realistic step.',
  },
  {
    q: 'What does BetterYou remember about me?',
    a: 'Your goals, patterns, wins, excuses, Top 3 daily priorities, and past conversations connect into one memory you can view and edit anytime.',
  },
  {
    q: 'Can I cancel anytime?',
    a: 'Yes. Start free, upgrade when you are ready, and change or cancel your plan anytime in Settings.',
  },
];

export function V3PricingSection() {
  const [yearly, setYearly] = useState(false);

  return (
    <section className={styles.pricingOuter} id="pricing">
      <div className={styles.pricingCardWrap}>
        <div className={styles.pricingHeader}>
          <div>
            <span className={styles.eyebrow}>PRICING</span>
            <h2>
              Start free.
              <br />
              <span>Commit when you&apos;re ready.</span>
            </h2>
          </div>
          <div className={styles.billingToggle} role="group" aria-label="Billing cycle">
            <button type="button" className={!yearly ? styles.billingActive : ''} onClick={() => setYearly(false)}>
              Monthly
            </button>
            <button type="button" className={yearly ? styles.billingActive : ''} onClick={() => setYearly(true)}>
              Yearly <span>· −20%</span>
            </button>
          </div>
        </div>

        <div className={styles.pricingGrid}>
          {/* Basic */}
          <article className={styles.priceCard}>
            <div className={styles.priceTier}>Basic</div>
            <div className={styles.priceValue}>
              <strong>Free</strong>
              <span>/month</span>
            </div>
            <p className={styles.priceDesc}>The basics of coaching, free forever.</p>
            <Link href="/register" className={styles.priceBtnDark}>
              Start free
            </Link>
            <ul className={styles.priceList}>
              <li><span>✓</span> 100 messages</li>
              <li><span>✓</span> Planner &amp; Tracker</li>
              <li><span>✓</span> 30-minute coach call</li>
              <li><span>✓</span> Advanced memory system</li>
            </ul>
          </article>

          {/* Pro (Highlighted Blue-to-White Gradient Card matching Figma) */}
          <article className={`${styles.priceCard} ${styles.priceCardFeatured}`}>
            <div className={styles.priceTopRow}>
              <div className={styles.priceTier}>Pro</div>
              <span className={styles.popularBadge}>MOST POPULAR</span>
            </div>
            <div className={styles.priceValue}>
              <strong>${yearly ? 15 : 19}</strong>
              <span>/month</span>
            </div>
            <p className={styles.priceDesc}>The full BetterYou, every day.</p>
            <Link href="/register" className={styles.priceBtnNavy}>
              Upgrade to Pro
            </Link>
            <ul className={styles.priceList}>
              <li><span>✓</span> Accountability Calls</li>
              <li><span>✓</span> 600 minute coach calls</li>
              <li><span>✓</span> Planner &amp; Tracker</li>
              <li><span>✓</span> Advanced memory system</li>
            </ul>
          </article>

          {/* Premium */}
          <article className={styles.priceCard}>
            <div className={styles.priceTier}>Premium</div>
            <div className={styles.priceValue}>
              <strong>${yearly ? 23 : 29}</strong>
              <span>/month</span>
            </div>
            <p className={styles.priceDesc}>Maximum accountability for serious goals.</p>
            <Link href="/register" className={styles.priceBtnDark}>
              Upgrade to Premium
            </Link>
            <ul className={styles.priceList}>
              <li><span>✓</span> Unlimited coaching calls</li>
              <li><span>✓</span> Accountability calls</li>
              <li><span>✓</span> Unlimited messages</li>
              <li><span>✓</span> Advanced memory</li>
              <li><span>✓</span> Planner &amp; Tracker</li>
            </ul>
          </article>
        </div>
      </div>
    </section>
  );
}

export function V3GoalPickerSection() {
  const [selectedId, setSelectedId] = useState('mom');

  return (
    <section className={styles.goalPickerSection} id="goals">
      <div className={styles.goalHeader}>
        <span className={styles.goalEyebrowPill}>EXAMPLE GOALS</span>
        <h2>
          Pick one. <span>We&apos;ll handle the follow-through.</span>
        </h2>
        <p className={styles.centerSub}>Real goals people start in their first week with BetterYou.</p>
      </div>

      <div className={styles.goalRowsBleed}>
        {GOAL_ROWS.map((row, rIdx) => (
          <div key={rIdx} className={styles.goalRow}>
            {row.map((item) => {
              const active = selectedId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={`${styles.goalPill} ${active ? styles.goalPillActive : ''}`}
                >
                  <span
                    className={styles.goalIconCircle}
                    style={
                      active
                        ? { background: '#2A9DBF', color: '#FFFFFF' }
                        : { background: item.bg, color: item.color }
                    }
                  >
                    <GoalIcon icon={item.icon} active={active} />
                  </span>
                  <span className={styles.goalLabel}>{item.label}</span>
                  {active ? (
                    <span className={styles.goalAddedBadge}>Added</span>
                  ) : (
                    item.sub && <span className={styles.goalSub}>· {item.sub}</span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      <div className={styles.goalFooter}>
        <Link href="/register" className={styles.ceruleanBtn}>
          Start your first goal →
        </Link>
        <small className={styles.goalFootnote}>Free to start · No card needed · 40+ goals to choose from</small>
      </div>
    </section>
  );
}

export function V3FaqSection() {
  const [openIdx, setOpenIdx] = useState<number>(0);

  return (
    <section className={styles.faqOuter} id="faq">
      <div className={styles.faqCard}>
        <div className={styles.faqLeft}>
          <span className={styles.eyebrow}>FAQ</span>
          <h2>
            Questions,
            <br />
            <span>answered straight</span>
          </h2>
          <p>Still unsure? Ask BetterYou itself — the free plan takes 30 seconds to start.</p>
        </div>
        <div className={styles.faqList}>
          {FAQS.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div key={item.q} className={`${styles.faqItem} ${isOpen ? styles.faqItemOpen : ''}`}>
                <button
                  type="button"
                  className={styles.faqTrigger}
                  aria-expanded={isOpen}
                  onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                >
                  <span>{item.q}</span>
                  <span className={styles.faqSymbol}>{isOpen ? '−' : '+'}</span>
                </button>
                {isOpen && <p className={styles.faqAnswer}>{item.a}</p>}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
