'use client';

import { useState, useEffect } from 'react';
import { HELP_ARTICLES as FAQS } from '@/lib/helpArticles';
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


export default function HelpPage() {
  const { state, authUser } = useAppContext();
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string>(FAQS[0].id);
  useEffect(()=>{try{const saved=JSON.parse(sessionStorage.getItem('betteryou-help-filter')||'null');if(saved){setQuery(saved.query||'');setActiveCategory(saved.category||null);requestAnimationFrame(()=>{const el=document.querySelector('.main-content');if(el)el.scrollTop=saved.scroll||0;});}}catch{}},[]);
  const remember=()=>sessionStorage.setItem('betteryou-help-filter',JSON.stringify({query,category:activeCategory,scroll:document.querySelector('.main-content')?.scrollTop||0}));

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
              <span className="v3-help-cat-count">{FAQS.filter(item=>item.category===cat.id).length} ARTICLES</span>
            </button>
          );
        })}
      </section>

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
                  {isOpen && (
                    <div>
                      <p className="v3-help-faq-answer">{item.a}</p>
                      <Link className="v3-help-read-article" href={'/help/'+item.id} onClick={remember}>Read article →</Link>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
