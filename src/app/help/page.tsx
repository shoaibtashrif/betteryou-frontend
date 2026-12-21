'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useAppContext } from '@/context/AppContext';
import V3TopUtility from '@/components/V3TopUtility';

const CATEGORIES = [
  {
    id: 'getting-started',
    icon: '🧭',
    title: 'Getting started',
    desc: 'Set up your coach and first plan',
    count: '8 ARTICLES',
    keyword: 'getting started',
  },
  {
    id: 'calls',
    icon: '📞',
    title: 'Calls & check-ins',
    desc: 'Scheduling, missed calls, voice',
    count: '12 ARTICLES',
    keyword: 'call',
  },
  {
    id: 'planner',
    icon: '📅',
    title: 'Planner & tracker',
    desc: 'Priorities, habits and streaks',
    count: '9 ARTICLES',
    keyword: 'planner',
  },
  {
    id: 'billing',
    icon: '💳',
    title: 'Billing & plan',
    desc: 'Upgrade, invoices, cancel anytime',
    count: '6 ARTICLES',
    keyword: 'plan',
  },
];

const POPULAR_TAGS = [
  'Missed check-in call',
  'Change coach voice',
  'Cancel subscription',
  'Privacy & data',
];

const FAQS = [
  {
    id: 'missed-call',
    category: 'calls',
    q: "My check-in call didn't ring. What should I do?",
    a: 'Make sure browser notifications are allowed for BetterYou and keep the app open in a tab. Missed calls are logged in Calls → History, and your coach can follow up with you directly in chat.',
  },
  {
    id: 'change-voice',
    category: 'calls',
    q: "How do I change my coach's voice or tone?",
    a: 'Open Settings → Voice & calls to choose from available coach voices and adjust your timezone. You can also update your coaching style preferences anytime under Settings → Profile.',
  },
  {
    id: 'reschedule-calls',
    category: 'calls',
    q: 'Can I reschedule or pause accountability calls?',
    a: 'Yes. Go to Accountability Calls to toggle calls On/Off globally, cancel an existing schedule, or add a new Morning Check-in, Evening Review, or custom recurring schedule.',
  },
  {
    id: 'privacy',
    category: 'getting-started',
    q: 'Is my conversation data private?',
    a: 'Yes. Your coaching conversations, daily priorities, and habit history stay private to your account. You can clear your chat history or delete your account anytime in Settings → Privacy & data.',
  },
  {
    id: 'cancel-plan',
    category: 'billing',
    q: 'How do I cancel or change my plan?',
    a: 'Visit Your Membership (/subscribe) and click Manage billing to open the Stripe billing portal. You can cancel anytime and keep Pro access until the end of your current billing period.',
  },
  {
    id: 'planner-habits',
    category: 'planner',
    q: 'How do Daily Planner and Habit Tracker connect with my Coach?',
    a: 'Your Top 3 daily priorities, schedule blocks, and 21-day habit streaks automatically sync into your coach context so your coach can hold you accountable without you repeating yourself.',
  },
];

export default function HelpPage() {
  const { state, authUser } = useAppContext();
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string>(FAQS[0].id);

  const firstName = (state.profile.name || authUser?.name || 'there').split(/\s+/)[0];

  const filteredFaqs = FAQS.filter((item) => {
    const matchesCat = !activeCategory || item.category === activeCategory;
    const q = query.trim().toLowerCase();
    const matchesQuery = !q || item.q.toLowerCase().includes(q) || item.a.toLowerCase().includes(q);
    return matchesCat && matchesQuery;
  });

  return (
    <div className="v3-page-shell">
      <header className="v3-page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <Link href="/coach" className="v3-util-circle" aria-label="Back to Coach" style={{ textDecoration: 'none' }}>
            ←
          </Link>
          <div className="v3-page-title-group">
            <h1>Help &amp; Support</h1>
            <p>Guides, answers and a real team behind them.</p>
          </div>
        </div>
        <V3TopUtility />
      </header>

      {/* Deep Navy Gradient Help Center Hero Banner matching help_light.png & help_dark.png */}
      <section className="v3-help-hero">
        <span className="v3-help-eyebrow">HELP CENTER</span>
        <h2>Hi {firstName}, how can we help?</h2>
        <div className="v3-help-search-wrap">
          <span aria-hidden="true" style={{ opacity: 0.6 }}>🔍</span>
          <input
            type="search"
            className="v3-help-search-input"
            placeholder='Search articles, e.g. "missed check-in call"'
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveCategory(null);
            }}
          />
          <kbd className="v3-help-kbd">⌘K</kbd>
        </div>
        <div className="v3-help-popular">
          <span>Popular:</span>
          {POPULAR_TAGS.map((tag) => (
            <button
              key={tag}
              type="button"
              className="v3-help-pop-pill"
              onClick={() => {
                setQuery(tag.split(' ')[0]);
                setActiveCategory(null);
              }}
            >
              {tag}
            </button>
          ))}
        </div>
      </section>

      {/* 4 Category Cards */}
      <section className="v3-help-cat-grid">
        {CATEGORIES.map((cat) => {
          const selected = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              className={`v3-help-cat-card${selected ? ' is-selected' : ''}`}
              onClick={() => setActiveCategory(selected ? null : cat.id)}
            >
              <div className="v3-help-cat-top">
                <span className="v3-sub-icon-tile">{cat.icon}</span>
                <span style={{ opacity: 0.65 }}>↗</span>
              </div>
              <strong>{cat.title}</strong>
              <p>{cat.desc}</p>
              <span className="v3-help-cat-count">{cat.count}</span>
            </button>
          );
        })}
      </section>

      {/* Frequently Asked Questions Card */}
      <section className="v3-help-faq-card">
        <div className="v3-help-faq-head">
          <h3>Frequently asked questions</h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {(activeCategory || query) && (
              <button
                type="button"
                className="v3-pill-btn"
                onClick={() => {
                  setActiveCategory(null);
                  setQuery('');
                }}
              >
                Show all
              </button>
            )}
            <a href="mailto:support@betteryoucoach.com" className="v3-pill-btn v3-pill-btn-navy">
              Email support ↗
            </a>
          </div>
        </div>

        <div className="v3-help-faq-list">
          {filteredFaqs.length === 0 ? (
            <p style={{ color: 'var(--color-text-secondary)', padding: '16px 0', margin: 0 }}>
              No articles match &ldquo;{query}&rdquo;. Try another keyword or email support@betteryoucoach.com.
            </p>
          ) : (
            filteredFaqs.map((item) => {
              const isOpen = openId === item.id;
              return (
                <div key={item.id} className="v3-help-faq-item">
                  <button
                    type="button"
                    className="v3-help-faq-trigger"
                    aria-expanded={isOpen}
                    onClick={() => setOpenId(isOpen ? '' : item.id)}
                  >
                    <span>{item.q}</span>
                    <span>{isOpen ? '⌃' : '⌄'}</span>
                  </button>
                  {isOpen && <p className="v3-help-faq-answer">{item.a}</p>}
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
