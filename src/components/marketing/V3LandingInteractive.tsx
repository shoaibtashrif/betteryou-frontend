'use client';

import { useState } from 'react';
import Link from 'next/link';
import styles from '@/app/landing.module.css';

const GOAL_ROWS = [
  ['30-min run · Daily', 'Call mom every Sunday · Weekly', 'Read 20 pages · Daily', 'Lights out by 11 PM · Daily'],
  ['Cook at home · 4x week', 'Mood check-in · Daily', '10 min stretch · Daily', 'Save $200 · This month', 'Phone-free mornings'],
  ['Date night · Friday', 'Gym 3x this week · Mon Wed Fri', 'Learn 10 Spanish words · Daily', '10k steps · Daily'],
];

const FAQS = [
  {
    q: 'Is BetterYou a real person?',
    a: 'No. BetterYou is an AI coach designed to remember your goals, patterns, and promises — available 24/7 by chat and voice without judgment.',
  },
  {
    q: 'How do accountability calls work?',
    a: 'You schedule morning check-ins, evening reviews, or custom call times. When the time arrives, your coach calls you for a real-time voice check-in.',
  },
  {
    q: 'What happens if I miss a call?',
    a: 'No guilt trips. Your coach follows up in chat, checks what got in the way, and helps you lock in the next realistic step.',
  },
  {
    q: 'What does BetterYou remember about me?',
    a: 'Your values, long-term goals, daily Top 3 priorities, habit streaks, and past conversations connect into one continuous memory.',
  },
  {
    q: 'Can I cancel anytime?',
    a: 'Yes. You can start free, upgrade when you are ready, and change or cancel your plan anytime in Settings.',
  },
];

export function V3PricingSection() {
  const [yearly, setYearly] = useState(false);

  return (
    <section className={styles.pricingSection} id="pricing">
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
            Yearly <b>-20%</b>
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
          <p className={styles.priceDesc}>The basics of coaching that sticks.</p>
          <Link href="/register" className={styles.priceBtnDark}>
            Start free
          </Link>
          <ul className={styles.priceList}>
            <li>✓ 100 messages</li>
            <li>✓ Planner &amp; Tracker</li>
            <li>✓ 30-minute voice call</li>
            <li>✓ Standard memory system</li>
          </ul>
        </article>

        {/* Pro (Highlighted White/Ice Card matching landing.png) */}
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
            <li>✓ Accountability calls</li>
            <li>✓ Unlimited coach chats</li>
            <li>✓ Planner &amp; Tracker</li>
            <li>✓ Advanced memory system</li>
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
            <li>✓ Unlimited priority calls</li>
            <li>✓ Voice check-ins daily</li>
            <li>✓ Unlimited messages</li>
            <li>✓ Advanced memory &amp; insights</li>
          </ul>
        </article>
      </div>
    </section>
  );
}

export function V3GoalPickerSection() {
  const [selected, setSelected] = useState('Call mom every Sunday · Weekly');

  return (
    <section className={styles.goalPickerSection}>
      <span className={styles.eyebrow}>PICK A GOAL</span>
      <h2>
        Pick one. <span>We&apos;ll handle the follow-through.</span>
      </h2>
      <p className={styles.centerSub}>Real goals people start in their first week with BetterYou.</p>

      <div className={styles.goalRows}>
        {GOAL_ROWS.map((row, rIdx) => (
          <div key={rIdx} className={styles.goalRow}>
            {row.map((item) => {
              const active = selected === item;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setSelected(item)}
                  className={`${styles.goalPill} ${active ? styles.goalPillActive : ''}`}
                >
                  <span className={styles.goalCheck}>{active ? '✓' : '○'}</span>
                  {item}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      <Link href="/register" className={styles.ceruleanBtn}>
        Start your first goal →
      </Link>
      <small className={styles.goalFootnote}>Free to start · No card needed · Set a goal in under 60s</small>
    </section>
  );
}

export function V3FaqSection() {
  const [openIdx, setOpenIdx] = useState<number>(0);

  return (
    <section className={styles.faqSection} id="faq">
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
                <span>{isOpen ? '−' : '+'}</span>
              </button>
              {isOpen && <p className={styles.faqAnswer}>{item.a}</p>}
            </div>
          );
        })}
      </div>
    </section>
  );
}

