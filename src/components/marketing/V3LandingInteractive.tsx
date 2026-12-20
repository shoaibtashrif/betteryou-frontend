'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import styles from '@/app/landing.module.css';

interface GoalChip { id: string; label: string; sub: string; color: string; icon: string; width: number; }
const GOAL_ROWS: GoalChip[][] = [
  [
    {
      "id": "proposal",
      "label": "Ship the client proposal",
      "sub": "This week",
      "color": "#2A9DBF",
      "icon": "6804842c6d7e93b4.svg",
      "width": 359
    },
    {
      "id": "run",
      "label": "30-min run",
      "sub": "21 days",
      "color": "#2FB36B",
      "icon": "de0cb05285b1f9b8.svg",
      "width": 246
    },
    {
      "id": "mom",
      "label": "Call mum every Sunday",
      "sub": "",
      "color": "#2A9DBF",
      "icon": "6e3fb2ca7f4611d9.svg",
      "width": 335
    },
    {
      "id": "read",
      "label": "Read 20 pages",
      "sub": "",
      "color": "#E9B44C",
      "icon": "38f89479da7e0065.svg",
      "width": 260
    },
    {
      "id": "sleep",
      "label": "Lights out by 11 PM",
      "sub": "Nightly",
      "color": "#8B7CF6",
      "icon": "f8dff3b13da759c7.svg",
      "width": 311
    }
  ],
  [
    {
      "id": "cook",
      "label": "Cook at home",
      "sub": "4x a week",
      "color": "#E8846B",
      "icon": "c9f316e382bb5c89.svg",
      "width": 284
    },
    {
      "id": "mood",
      "label": "Mood check-in",
      "sub": "",
      "color": "#2A9DBF",
      "icon": "0cc87bae0592dd73.svg",
      "width": 250
    },
    {
      "id": "stretch",
      "label": "10-min stretch",
      "sub": "",
      "color": "#2FB36B",
      "icon": "585575b1c121bb98.svg",
      "width": 258
    },
    {
      "id": "save",
      "label": "Save $200",
      "sub": "This month",
      "color": "#E9B44C",
      "icon": "03c7e0afa6bf33cb.svg",
      "width": 263
    },
    {
      "id": "phonefree",
      "label": "Phone-free mornings",
      "sub": "",
      "color": "#8B7CF6",
      "icon": "4237df16bf267509.svg",
      "width": 307
    }
  ],
  [
    {
      "id": "portfolio",
      "label": "Finish the portfolio site",
      "sub": "2 weeks",
      "color": "#2A9DBF",
      "icon": "00a1857bf80c2d60.svg",
      "width": 342
    },
    {
      "id": "date",
      "label": "Date night",
      "sub": "Fridays",
      "color": "#E8846B",
      "icon": "dbbc294b31a863f9.svg",
      "width": 238
    },
    {
      "id": "gym",
      "label": "Gym 3x this week",
      "sub": "Mon \u00b7 Wed \u00b7 Fri",
      "color": "#2FB36B",
      "icon": "ced67e342b41459a.svg",
      "width": 343
    },
    {
      "id": "spanish",
      "label": "Learn 10 Spanish words",
      "sub": "",
      "color": "#E9B44C",
      "icon": "272099a1707ff806.svg",
      "width": 331
    },
    {
      "id": "steps",
      "label": "10k steps",
      "sub": "",
      "color": "#2FB36B",
      "icon": "fbc4423214c03f35.svg",
      "width": 219
    },
    {
      "id": "meditate",
      "label": "Meditate 5 min",
      "sub": "Mornings",
      "color": "#8B7CF6",
      "icon": "5ef6ec428c4a3cf6.svg",
      "width": 286
    }
  ]
];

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
            <button type="button" aria-pressed={!yearly} className={!yearly ? styles.billingActive : ''} onClick={() => setYearly(false)}>
              Monthly
            </button>
            <button type="button" aria-pressed={yearly} className={yearly ? styles.billingActive : ''} onClick={() => setYearly(true)}>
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
            {[0, 1].map(copy => <div key={copy} className={styles.goalRowCopy} aria-hidden={copy === 1 ? true : undefined}>
              {row.map(item => {
                const active = selectedId === item.id;
                return <button key={item.id} type="button" tabIndex={copy === 1 ? -1 : 0} aria-pressed={active}
                  onClick={() => setSelectedId(item.id)}
                  style={{ width: item.width }}
                  className={`${styles.goalPill} ${active ? styles.goalPillActive : ''}`}>
                  <span className={styles.goalIconCircle} style={{ background: `linear-gradient(135deg, #ffffff47, transparent), ${item.color}` }}>
                    <Image src={'/images/figma/landing-review/' + item.icon} width={18} height={18} alt="" />
                  </span>
                  <span className={styles.goalLabel}>{item.label}</span>
                  {active ? <span className={styles.goalAddedBadge}>Added</span> : item.sub && <span className={styles.goalSub}>· {item.sub}</span>}
                </button>;
              })}
            </div>)}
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
            <span>answered straight.</span>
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
                  aria-controls={`faq-answer-${idx}`}
                  id={`faq-question-${idx}`}
                  onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                >
                  <span>{item.q}</span>
                  <span className={styles.faqSymbol}>{isOpen ? '−' : '+'}</span>
                </button>
                <div id={`faq-answer-${idx}`} role="region" aria-labelledby={`faq-question-${idx}`} hidden={!isOpen}><p className={styles.faqAnswer}>{item.a}</p></div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
