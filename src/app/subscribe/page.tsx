'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { billingRequest, BillingStatus } from '@/lib/apiClient';
import { useAppContext } from '@/context/AppContext';
import { SubscriptionTier } from '@/lib/types';
import V3TopUtility from '@/components/V3TopUtility';

function formatPrice(unitAmount: number, currency: string): string {
  const code = currency.toUpperCase();
  const major = unitAmount / 100;
  const formatted = Number.isInteger(major) ? String(major) : major.toFixed(2);
  if (code === 'CAD') return `CA$${formatted}`;
  if (code === 'USD') return `$${formatted}`;
  if (code === 'EUR') return `€${formatted}`;
  if (code === 'GBP') return `£${formatted}`;
  return `${code} ${formatted}`;
}

function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function PlanIcon({ tier }: { tier: SubscriptionTier }) {
  if (tier === 'pro') {
    return (
      <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <path d="M10 2.5l2.3 4.7 5.2.7-3.8 3.6.9 5.2-4.6-2.5-4.6 2.5.9-5.2-3.8-3.6 5.2-.7L10 2.5z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
    );
  }
  if (tier === 'elite') {
    return (
      <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <path d="M3 15.5l5-9 3.5 5 2-3 3.5 7H3z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M10 16V9M10 9C10 6 7.5 4 4.5 4c0 3 2.2 5 5.5 5zm0 0c0-3 2.5-5 5.5-5 0 3-2.2 5-5.5 5z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const BASIC_FEATURES = [
  { text: '100 messages', included: true },
  { text: 'Basic planner', included: true },
  { text: 'Goal tracker (3 goals)', included: true },
  { text: 'Unlimited coaching', included: false },
  { text: 'Memory & context', included: false },
  { text: 'Accountability calls', included: false },
];

const PRO_FEATURES = [
  { text: 'Accountability calls', included: true },
  { text: '600 minute coach calls', included: true },
  { text: 'Unlimited messages', included: true },
  { text: 'Planner & Tracker', included: true },
  { text: 'Advanced memory system', included: true },
];

const PREMIUM_FEATURES = [
  { text: 'Everything in Pro', included: true },
  { text: 'Maximum coaching calls', included: true },
  { text: 'Maximum messaging access', included: true },
  { text: 'Our highest level of coaching access and accountability', included: true },
  { text: 'Advanced memory', included: true },
  { text: 'Planner & Tracker', included: true },
];

export default function SubscribePage() {
  const { state, authUser, dispatch } = useAppContext();
  const [billing, setBilling] = useState<BillingStatus | null>(null);
  const [yearly, setYearly] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [showWelcomeModal, setShowWelcomeModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const admin = authUser?.role === 'admin';
  const firstName = (state.profile.name || authUser?.email?.split('@')[0] || 'there').trim().split(/\s+/)[0];

  useEffect(() => {
    if (!authUser) return;
    let stopped = false;
    const params = new URLSearchParams(window.location.search);
    const returned = params.get('checkout');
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
            if (data.hasAccess) {
              // Show Welcome to Pro modal once after server-verified Stripe activation.
              const seenKey = `betteryou_welcome_pro_${data.paid_until || 'active'}`;
              if (!window.sessionStorage.getItem(seenKey)) {
                window.sessionStorage.setItem(seenKey, '1');
                setShowWelcomeModal(true);
              }
              setNotice('Payment confirmed. Pro is active.');
            } else {
              setNotice('Payment confirmation is pending. Refresh this page shortly.');
            }
            window.history.replaceState({}, '', '/subscribe');
          }
          if (returned === 'cancelled') {
            setNotice('Checkout cancelled. You can subscribe whenever you are ready.');
            window.history.replaceState({}, '', '/subscribe');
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
  const cancelScheduled = Boolean(paid && billing?.cancel_at_period_end);
  const currentTier: SubscriptionTier = admin
    ? 'elite'
    : billing?.managed
      ? paid
        ? 'pro'
        : 'free'
      : state.subscription.tier;

  const monthPrice = billing?.prices?.month || null;
  const yearPrice = billing?.prices?.year || null;
  const yearlyConfigured = Boolean(yearPrice);

  async function openBilling(action: 'checkout' | 'portal') {
    setBusy(true);
    setError('');
    try {
      if (action === 'checkout') {
        const interval: 'month' | 'year' = yearly ? 'year' : 'month';
        if (interval === 'year' && !yearlyConfigured) {
          setError('Yearly billing is not configured yet. Please select Monthly to subscribe.');
          setBusy(false);
          return;
        }
        const result = await billingRequest<{ url: string }>('checkout', 'POST', { interval, plan: 'pro' });
        window.location.assign(result.url);
      } else {
        const result = await billingRequest<{ url: string }>('portal', 'POST');
        window.location.assign(result.url);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to open billing.');
      setBusy(false);
    }
  }

  // Real usage bound from server
  const messagesUsed = billing?.usage?.messagesThisMonth ?? (state.subscription.messagesUsedToday || 0);
  const messagesCap = billing?.usage?.messagesLimit ?? 100;
  const msgPct = Math.min(100, Math.round((messagesUsed / Math.max(1, messagesCap)) * 100));

  const voiceUsed = billing?.usage?.voiceMinutesThisMonth ?? 0;
  const voiceCap = billing?.usage?.voiceMinutesLimit ?? (currentTier === 'free' ? 30 : 600);
  const voicePct = Math.min(100, Math.round((voiceUsed / Math.max(1, voiceCap)) * 100));

  // Display Pro price accurately from live Stripe price or active contract
  const activeContractPrice =
    paid && billing?.activeContract?.unitAmount && billing.activeContract.currency
      ? formatPrice(billing.activeContract.unitAmount, billing.activeContract.currency)
      : null;

  let proPriceMain = '$19';
  let proPricePeriod = '/month';
  let proFootnote = 'Billed monthly · cancel anytime';

  if (paid && activeContractPrice) {
    const isYr = billing?.activeContract?.interval === 'year';
    proPriceMain = isYr && billing?.activeContract?.unitAmount && billing.activeContract.currency
      ? formatPrice(Math.round(billing.activeContract.unitAmount / 12), billing.activeContract.currency)
      : activeContractPrice;
    proPricePeriod = '/month';
    const endDate = formatShortDate(billing?.paid_until);
    proFootnote = cancelScheduled
      ? `Cancellation scheduled · Access ends ${endDate}`
      : endDate
        ? `Renews ${endDate} · cancel anytime`
        : 'Billed monthly · cancel anytime';
  } else if (yearly) {
    if (yearPrice) {
      const monthlyEq = formatPrice(Math.round(yearPrice.unitAmount / 12), yearPrice.currency);
      const totalAnnual = formatPrice(yearPrice.unitAmount, yearPrice.currency);
      proPriceMain = monthlyEq;
      proPricePeriod = '/month';
      proFootnote = `Billed yearly at ${totalAnnual} · cancel anytime`;
    } else {
      proPriceMain = 'Coming soon';
      proPricePeriod = '';
      proFootnote = 'Annual billing is being finalized · switch to Monthly to subscribe';
    }
  } else if (monthPrice) {
    proPriceMain = formatPrice(monthPrice.unitAmount, monthPrice.currency);
    proPricePeriod = '/month';
    proFootnote = 'Billed monthly · cancel anytime';
  }

  const paidUntilFormatted = formatShortDate(billing?.paid_until);
  const activeSinceFormatted = formatShortDate(billing?.activeContract?.activeSince);
  const checkoutDisabled =
    busy ||
    admin ||
    !billing?.configured ||
    (yearly && !yearlyConfigured);

  return (
    <div className="v3-page-shell v3-sub-page">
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

      {/* Top Current Plan Strip — matches Figma 701:57887 (Basic) and 701:62170 (Active Pro) */}
      <section className="v3-sub-summary-bar">
        {paid && !admin ? (
          <>
            <div className="v3-sub-summary-left">
              <div className="v3-sub-summary-plan">
                <span className="v3-sub-icon-tile">
                  <PlanIcon tier="pro" />
                </span>
                <div>
                  <span className="v3-mono-label">CURRENT PLAN</span>
                  <strong>{cancelScheduled ? 'Pro · Cancellation scheduled' : 'Pro'}</strong>
                </div>
              </div>
              {paidUntilFormatted && (
                <div className="v3-sub-billing-date">
                  <span className="v3-mono-label">
                    {cancelScheduled ? 'ACCESS ENDS' : 'NEXT BILLING'}
                  </span>
                  <strong>{paidUntilFormatted}</strong>
                </div>
              )}
            </div>

            <div className="v3-sub-summary-actions">
              <button
                type="button"
                className="v3-sub-action-btn"
                disabled={busy}
                onClick={() => void openBilling('portal')}
              >
                {cancelScheduled ? 'Manage / Reactivate' : 'Manage billing'}
              </button>
              {!cancelScheduled && (
                <button
                  type="button"
                  className="v3-sub-action-btn is-subtle"
                  disabled={busy}
                  onClick={() => setShowCancelModal(true)}
                >
                  Cancel subscription
                </button>
              )}
            </div>
          </>
        ) : (
          <>
            <div className="v3-sub-summary-plan">
              <span className="v3-sub-icon-tile">
                <PlanIcon tier={currentTier} />
              </span>
              <div>
                <span className="v3-mono-label">CURRENT PLAN</span>
                <strong>{admin ? 'Owner · Unlimited' : 'Basic · Free'}</strong>
              </div>
            </div>

            <div className="v3-sub-meter">
              <div className="v3-sub-meter-head">
                <span>Messages today</span>
                <strong>
                  {messagesUsed} / {currentTier === 'free' ? messagesCap : '∞'}
                </strong>
              </div>
              <div className="v3-sub-meter-track">
                <span style={{ width: `${Math.max(4, msgPct)}%` }} />
              </div>
            </div>

            <div className="v3-sub-meter">
              <div className="v3-sub-meter-head">
                <span>Coach call minutes · this month</span>
                <strong>
                  {voiceUsed} / {voiceCap}
                </strong>
              </div>
              <div className="v3-sub-meter-track">
                <span style={{ width: `${Math.max(4, voicePct)}%` }} />
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {billing?.status && billing.status !== 'none' && !admin && (
                <button type="button" className="v3-sub-action-btn" disabled={busy} onClick={() => void openBilling('portal')}>
                  Manage billing
                </button>
              )}
              <div className="v3-segmented" role="group" aria-label="Billing period">
                <button type="button" className={!yearly ? 'is-active' : ''} onClick={() => { setYearly(false); setError(''); }}>
                  Monthly
                </button>
                <button type="button" className={yearly ? 'is-active' : ''} onClick={() => { setYearly(true); setError(''); }}>
                  Yearly <span style={{ color: '#16A34A', fontWeight: 600 }}>-20%</span>
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      {/* 3 Membership Cards — exact Figma 701:57887 / 701:62170 layout */}
      <section className="v3-sub-grid">
        {/* Basic */}
        <article className="v3-sub-card">
          <div className="v3-sub-card-top">
            <div className="v3-sub-plan-title">
              <span className="v3-sub-icon-tile">
                <PlanIcon tier="free" />
              </span>
              <strong>Basic</strong>
            </div>
            {currentTier === 'free' && <span className="v3-sub-pill">Current plan</span>}
          </div>

          <div className="v3-sub-price">
            <strong>Free</strong>
          </div>
          <p className="v3-sub-desc">Take your first step toward a better you</p>

          <div className="v3-sub-divider" />
          <span className="v3-mono-label">WHAT&apos;S INCLUDED</span>

          <ul className="v3-sub-features">
            {BASIC_FEATURES.map((f) => (
              <li key={f.text} className={f.included ? '' : 'is-disabled'}>
                <span className={`v3-sub-check${f.included ? '' : ' is-no'}`}>{f.included ? '✓' : '×'}</span>
                <span>{f.text}</span>
              </li>
            ))}
          </ul>

          <div className="v3-sub-cta-wrap">
            {currentTier === 'free' ? (
              <button type="button" className="v3-sub-cta is-current" disabled>
                ✓ Your current plan
              </button>
            ) : paid && !admin ? (
              <button
                type="button"
                className="v3-sub-cta"
                disabled={busy}
                onClick={() => (cancelScheduled ? void openBilling('portal') : setShowCancelModal(true))}
              >
                Switch to Basic
              </button>
            ) : (
              <button type="button" className="v3-sub-cta" disabled>
                Free plan
              </button>
            )}
          </div>
        </article>

        {/* Pro (Featured) */}
        <article className="v3-sub-card is-featured">
          <div className="v3-sub-card-top">
            <div className="v3-sub-plan-title">
              <span className="v3-sub-icon-tile">
                <PlanIcon tier="pro" />
              </span>
              <strong>Pro</strong>
            </div>
            {currentTier === 'pro' ? (
              <span className="v3-sub-pill is-featured-current">Your plan</span>
            ) : (
              <span className="v3-sub-pill is-popular">Most popular</span>
            )}
          </div>

          <div className="v3-sub-price">
            <strong>{proPriceMain}</strong>
            {proPricePeriod && <span>{proPricePeriod}</span>}
          </div>
          <p className="v3-sub-desc">The full BetterYou experience, every day.</p>

          <div className="v3-sub-divider" />
          <span className="v3-mono-label">EVERYTHING IN BASIC, PLUS</span>

          <ul className="v3-sub-features">
            {PRO_FEATURES.map((f) => (
              <li key={f.text}>
                <span className="v3-sub-check">✓</span>
                <span>{f.text}</span>
              </li>
            ))}
          </ul>

          <div className="v3-sub-cta-wrap">
            {currentTier === 'pro' ? (
              <button
                type="button"
                className="v3-sub-cta is-featured-active"
                disabled={busy}
                onClick={() => void openBilling('portal')}
              >
                {cancelScheduled
                  ? `Access ends ${paidUntilFormatted}`
                  : activeSinceFormatted
                    ? `✓ Active since ${activeSinceFormatted}`
                    : '✓ Your current plan'}
              </button>
            ) : (
              <button
                type="button"
                className="v3-sub-cta is-featured"
                disabled={checkoutDisabled}
                onClick={() => void openBilling('checkout')}
              >
                {busy
                  ? 'Opening Stripe…'
                  : yearly && !yearlyConfigured
                    ? 'Yearly coming soon'
                    : 'Upgrade to Pro →'}
              </button>
            )}
            <small className="v3-sub-footnote">{proFootnote}</small>
          </div>
        </article>

        {/* Premium (Coming soon — strictly disabled per Owner Decision) */}
        <article className="v3-sub-card">
          <div className="v3-sub-card-top">
            <div className="v3-sub-plan-title">
              <span className="v3-sub-icon-tile">
                <PlanIcon tier="elite" />
              </span>
              <strong>Premium</strong>
            </div>
            {currentTier === 'elite' && <span className="v3-sub-pill">Current plan</span>}
          </div>

          <div className="v3-sub-price">
            <strong>Coming soon</strong>
          </div>
          <p className="v3-sub-desc">Our highest level of coaching access</p>

          <div className="v3-sub-divider" />
          <span className="v3-mono-label">WHAT&apos;S INCLUDED</span>

          <ul className="v3-sub-features">
            {PREMIUM_FEATURES.map((f) => (
              <li key={f.text}>
                <span className="v3-sub-check">✓</span>
                <span>{f.text}</span>
              </li>
            ))}
          </ul>

          <div className="v3-sub-cta-wrap">
            <button type="button" className="v3-sub-cta" disabled>
              Coming soon
            </button>
          </div>
        </article>
      </section>

      {/* Bottom Trust Strip */}
      <footer className="v3-sub-trust-bar">
        <div className="v3-sub-trust-item">
          <span className="v3-sub-icon-tile">
            <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <rect x="4" y="9" width="12" height="8" rx="2" stroke="currentColor" strokeWidth="1.5" />
              <path d="M7 9V6.5a3 3 0 016 0V9" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </span>
          <div>
            <strong>Secure payments</strong>
            <small>Processed by Stripe</small>
          </div>
        </div>
        <div className="v3-sub-trust-item">
          <span className="v3-sub-icon-tile">
            <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path d="M4 7h11l-2.5-2.5M16 13H5l2.5 2.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <div>
            <strong>Cancel anytime</strong>
            <small>Access lasts until period ends</small>
          </div>
        </div>
        <div className="v3-sub-trust-item">
          <span className="v3-sub-icon-tile">
            <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path d="M10 3l6 2.5v4.5c0 3.7-2.6 6.4-6 7.5-3.4-1.1-6-3.8-6-7.5V5.5L10 3z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
            </svg>
          </span>
          <div>
            <strong>Price locked</strong>
            <small>Your rate never increases</small>
          </div>
        </div>
        <Link href="/help" className="v3-pill-btn">
          ? Billing FAQ
        </Link>
      </footer>

      {/* Welcome to Pro Modal (Figma 701:59175 — shown once after verified Stripe activation) */}
      {showWelcomeModal && paid && (
        <div className="v3-sub-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="welcome-pro-title">
          <div className="v3-sub-modal v3-sub-welcome-modal">
            <div className="v3-sub-modal-badge">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M5 12.5l4.5 4.5L19 7.5" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <span className="v3-sub-modal-pill">PRO ACTIVE</span>
            <h2 id="welcome-pro-title">Welcome to Pro, {firstName}.</h2>
            <p className="v3-sub-modal-sub">
              Pro is on. BetterYou now remembers your goals, tracks your commitments and calls you on schedule.
            </p>
            <ul className="v3-sub-modal-list">
              <li><span>600 minute coach calls</span><b>✓</b></li>
              <li><span>Advanced memory system</span><b>✓</b></li>
              <li><span>Accountability calls</span><b>✓</b></li>
              <li><span>Planner &amp; Tracker</span><b>✓</b></li>
            </ul>
            <div className="v3-sub-modal-meta">
              <span>
                {activeContractPrice ? `${activeContractPrice} / ${billing?.activeContract?.interval === 'year' ? 'year' : 'month'}` : 'Pro plan'}
                {paidUntilFormatted ? ` · next billing ${paidUntilFormatted}` : ''}
              </span>
              {billing?.activeContract?.latestReceiptUrl ? (
                <a href={billing.activeContract.latestReceiptUrl} target="_blank" rel="noreferrer">
                  View receipt
                </a>
              ) : (
                <button type="button" className="v3-sub-inline-link" onClick={() => void openBilling('portal')}>
                  View receipt
                </button>
              )}
            </div>
            <Link href="/coach" className="v3-sub-modal-primary" onClick={() => setShowWelcomeModal(false)}>
              Start my first Pro session →
            </Link>
          </div>
        </div>
      )}

      {/* Existing Cancel Pro Modal (Figma 701:59710 — retains working period-end cancellation via Stripe) */}
      {showCancelModal && paid && (
        <div className="v3-sub-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="cancel-pro-title">
          <div className="v3-sub-modal v3-sub-cancel-modal">
            <div className="v3-sub-cancel-icon" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <path d="M10 16.5s-5.8-3.6-5.8-7.8A3.3 3.3 0 0110 6.3a3.3 3.3 0 015.8 2.4c0 4.2-5.8 7.8-5.8 7.8z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
              </svg>
            </div>
            <h2 id="cancel-pro-title">Before you go, {firstName}...</h2>
            <p className="v3-sub-modal-sub">
              If you cancel, Pro stays active until {paidUntilFormatted || 'the end of your billing period'}. After that you&apos;ll lose:
            </p>
            <ul className="v3-sub-cancel-lose-list">
              <li><span>×</span> Accountability calls</li>
              <li><span>×</span> 600 minute coach calls</li>
              <li><span>×</span> Unlimited messaging</li>
            </ul>
            <div className="v3-sub-cancel-actions">
              <button type="button" className="v3-sub-keep-btn" onClick={() => setShowCancelModal(false)}>
                Keep Pro
              </button>
              <button
                type="button"
                className="v3-sub-cancel-confirm-btn"
                disabled={busy}
                onClick={() => void openBilling('portal')}
              >
                {busy ? 'Opening Stripe…' : 'Cancel subscription'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
