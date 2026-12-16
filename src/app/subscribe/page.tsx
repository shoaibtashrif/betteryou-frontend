'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { billingRequest, BillingStatus } from '@/lib/apiClient';
import { useAppContext } from '@/context/AppContext';
import { SubscriptionTier } from '@/lib/types';
import V3TopUtility from '@/components/V3TopUtility';

const PLANS = [
  {
    tier: 'free' as SubscriptionTier,
    name: 'Basic',
    icon: '🌱',
    monthlyPrice: 'Free',
    yearlyPrice: 'Free',
    period: '',
    description: 'Get started with the basics of coaching.',
    sectionLabel: "WHAT'S INCLUDED",
    features: [
      { text: '100 messages', included: true },
      { text: 'Basic planner', included: true },
      { text: 'Goal tracker (3 goals)', included: true },
      { text: 'Unlimited coaching', included: false },
      { text: 'Memory & context', included: false },
      { text: 'Accountability calls', included: false },
    ],
    featured: false,
  },
  {
    tier: 'pro' as SubscriptionTier,
    name: 'Pro',
    icon: '☆',
    monthlyPrice: 'CA$1',
    yearlyPrice: 'CA$1',
    period: '/month',
    description: 'The full BetterYou experience, every day.',
    sectionLabel: 'EVERYTHING IN BASIC, PLUS',
    features: [
      { text: 'Accountability calls', included: true },
      { text: 'Unlimited messages', included: true },
      { text: 'Full planner & schedule', included: true },
      { text: 'Unlimited habits & goals', included: true },
      { text: 'Advanced memory system', included: true },
    ],
    featured: true,
  },
  {
    tier: 'elite' as SubscriptionTier,
    name: 'Premium',
    icon: '⛰',
    monthlyPrice: 'Coming soon',
    yearlyPrice: 'Coming soon',
    period: '',
    description: 'Maximum accountability for serious goals.',
    sectionLabel: "WHAT'S INCLUDED",
    features: [
      { text: 'Everything in Pro', included: true },
      { text: 'Unlimited coaching calls', included: true },
      { text: 'Priority AI responses', included: true },
      { text: 'Weekly progress reports', included: true },
      { text: 'Proactive check-ins', included: true },
    ],
    featured: false,
  },
];

export default function SubscribePage() {
  const { state, authUser, dispatch } = useAppContext();
  const [billing, setBilling] = useState<BillingStatus | null>(null);
  const [yearly, setYearly] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const admin = authUser?.role === 'admin';

  useEffect(() => {
    if (!authUser) return;
    let stopped = false;
    const returned = new URLSearchParams(window.location.search).get('checkout');
    async function refresh() {
      try {
        if (!admin) await billingRequest('sync', 'POST');
        const data = await billingRequest<BillingStatus>();
        if (!stopped) {
          setBilling(data);
          if (data.managed && !admin) {
            dispatch({ type: 'SET_SUBSCRIPTION_TIER', payload: data.hasAccess ? 'pro' : 'free' });
          }
          if (returned === 'success') {
            setNotice(
              data.hasAccess
                ? 'Payment confirmed. Pro is active.'
                : 'Payment confirmation is pending. Refresh this page shortly.',
            );
          }
          if (returned === 'cancelled') {
            setNotice('Checkout cancelled. You can subscribe whenever you are ready.');
          }
        }
      } catch (e) {
        if (!stopped) setError(e instanceof Error ? e.message : 'Unable to load billing.');
      }
    }
    void refresh();
    return () => {
      stopped = true;
    };
  }, [authUser, admin, dispatch]);

  const paid = Boolean(billing?.hasAccess);
  const currentTier: SubscriptionTier = admin
    ? 'elite'
    : billing?.managed
      ? paid
        ? 'pro'
        : 'free'
      : state.subscription.tier;

  async function openBilling(action: 'checkout' | 'portal') {
    setBusy(true);
    setError('');
    try {
      const result = await billingRequest<{ url: string }>(action, 'POST');
      window.location.assign(result.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to open billing.');
      setBusy(false);
    }
  }

  const messagesUsed = state.subscription.messagesUsedToday || 0;
  const messagesCap = currentTier === 'free' ? 100 : 1000;
  const msgPct = Math.min(100, Math.round((messagesUsed / messagesCap) * 100));
  const currentPlanLabel = admin
    ? 'Owner · Unlimited'
    : currentTier === 'pro'
      ? 'Pro · Active'
      : currentTier === 'elite'
        ? 'Premium'
        : 'Basic · Free';

  return (
    <div className="v3-page-shell">
      <header className="v3-page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <Link href="/coach" className="v3-util-circle" aria-label="Back to Coach" style={{ textDecoration: 'none' }}>
            ←
          </Link>
          <div className="v3-page-title-group">
            <h1>Your membership</h1>
            <p>Select the tier that matches your commitment level</p>
          </div>
        </div>
        <V3TopUtility />
      </header>

      {error && (
        <div role="alert" className="v3-task-row" style={{ borderColor: '#EF4444', color: '#DC2626' }}>
          <span className="v3-task-text">{error}</span>
        </div>
      )}
      {notice && (
        <div role="status" className="v3-task-row" style={{ borderColor: '#22C55E', color: '#15803D' }}>
          <span className="v3-task-text">✓ {notice}</span>
        </div>
      )}
      {admin && (
        <div className="v3-task-row">
          <span className="v3-task-text">
            Owner and administrator accounts have all features unlocked. No subscription is required.
          </span>
        </div>
      )}

      {/* Top Usage & Billing Summary Bar matching subscribe_light.png / subscribe_dark.png */}
      <section className="v3-sub-summary-bar">
        <div className="v3-sub-summary-plan">
          <span className="v3-sub-icon-tile">🌱</span>
          <div>
            <span className="v3-mono-label">CURRENT PLAN</span>
            <strong>{currentPlanLabel}</strong>
          </div>
        </div>

        <div className="v3-sub-meter">
          <div className="v3-sub-meter-head">
            <span>Messages today</span>
            <strong>
              {messagesUsed} / {currentTier === 'free' ? '100' : '∞'}
            </strong>
          </div>
          <div className="v3-sub-meter-track">
            <span style={{ width: `${Math.max(4, msgPct)}%` }} />
          </div>
        </div>

        <div className="v3-sub-meter">
          <div className="v3-sub-meter-head">
            <span>Coach call access</span>
            <strong>{currentTier === 'free' ? '30 min / mo' : 'Full access'}</strong>
          </div>
          <div className="v3-sub-meter-track">
            <span style={{ width: currentTier === 'free' ? '35%' : '100%' }} />
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {billing?.status && billing.status !== 'none' && !admin && (
            <button type="button" className="v3-pill-btn" disabled={busy} onClick={() => void openBilling('portal')}>
              Manage billing
            </button>
          )}
          <div className="v3-segmented" role="group" aria-label="Billing period">
            <button type="button" className={!yearly ? 'is-active' : ''} onClick={() => setYearly(false)}>
              Monthly
            </button>
            <button type="button" className={yearly ? 'is-active' : ''} onClick={() => setYearly(true)}>
              Yearly <span style={{ color: '#22C55E', fontWeight: 600 }}>-20%</span>
            </button>
          </div>
        </div>
      </section>

      {/* 3 Membership Cards */}
      <section className="v3-sub-grid">
        {PLANS.map((plan) => {
          const isCurrent = currentTier === plan.tier;
          return (
            <article key={plan.tier} className={`v3-sub-card${plan.featured ? ' is-featured' : ''}`}>
              <div className="v3-sub-card-top">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span className="v3-sub-icon-tile">{plan.icon}</span>
                  <strong style={{ fontSize: '1.05rem' }}>{plan.name}</strong>
                </div>
                {isCurrent && <span className="v3-sub-pill">Current plan</span>}
                {plan.featured && !isCurrent && <span className="v3-sub-pill is-popular">Most popular</span>}
              </div>

              <div className="v3-sub-price">
                <strong>{yearly ? plan.yearlyPrice : plan.monthlyPrice}</strong>
                {plan.period && <span>{plan.period}</span>}
              </div>
              <p className="v3-sub-desc">{plan.description}</p>

              <div className="v3-sub-divider" />
              <span className="v3-mono-label" style={{ opacity: plan.featured ? 0.85 : 1 }}>
                {plan.sectionLabel}
              </span>

              <ul className="v3-sub-features">
                {plan.features.map((f) => (
                  <li key={f.text} className={f.included ? '' : 'is-disabled'}>
                    <span className={`v3-sub-check${f.included ? '' : ' is-no'}`}>{f.included ? '✓' : '×'}</span>
                    <span>{f.text}</span>
                  </li>
                ))}
              </ul>

              <div style={{ marginTop: 'auto', paddingTop: 18 }}>
                {isCurrent ? (
                  <button type="button" className="v3-sub-cta is-current" disabled>
                    ✓ Your current plan
                  </button>
                ) : (
                  <button
                    type="button"
                    className={`v3-sub-cta${plan.featured ? ' is-featured' : ''}`}
                    disabled={busy || admin || plan.tier !== 'pro' || !billing?.configured}
                    onClick={() => void openBilling('checkout')}
                  >
                    {plan.tier === 'pro'
                      ? busy
                        ? 'Opening Stripe…'
                        : 'Upgrade to Pro →'
                      : plan.tier === 'elite'
                        ? 'Coming soon'
                        : 'Free plan'}
                  </button>
                )}
                {plan.featured && (
                  <small className="v3-sub-footnote">
                    {paid && billing?.paid_until
                      ? `${billing.cancel_at_period_end ? 'Access ends' : 'Renews'} ${new Date(billing.paid_until).toLocaleDateString()}`
                      : 'Billed monthly · cancel anytime'}
                  </small>
                )}
              </div>
            </article>
          );
        })}
      </section>

      {/* Bottom Trust Strip */}
      <footer className="v3-sub-trust-bar">
        <div className="v3-sub-trust-item">
          <span className="v3-sub-icon-tile">🔒</span>
          <div>
            <strong>Secure payments</strong>
            <small>Processed by Stripe</small>
          </div>
        </div>
        <div className="v3-sub-trust-item">
          <span className="v3-sub-icon-tile">⇄</span>
          <div>
            <strong>Cancel anytime</strong>
            <small>Access lasts until period ends</small>
          </div>
        </div>
        <div className="v3-sub-trust-item">
          <span className="v3-sub-icon-tile">🛡</span>
          <div>
            <strong>Price locked</strong>
            <small>Your rate never increases</small>
          </div>
        </div>
        <Link href="/help" className="v3-pill-btn">
          ? Billing FAQ
        </Link>
      </footer>
    </div>
  );
}
