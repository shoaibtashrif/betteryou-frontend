'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAppContext } from '@/context/AppContext';
import ThemeControl from '@/components/ThemeControl';
import DeleteAccount from '@/components/DeleteAccount';
import V3TopUtility from '@/components/V3TopUtility';
import { CartesiaVoice } from '@/lib/types';
import { fetchCartesiaVoices, selectCartesiaVoice } from '@/lib/apiClient';

export type SettingsTabId =
  | 'profile'
  | 'voice'
  | 'notifications'
  | 'appearance'
  | 'subscription'
  | 'privacy'
  | 'help';

const COMMON_TIMEZONES = [
  { value: 'America/Toronto', label: 'Eastern Time — Toronto / New York (America/Toronto)' },
  { value: 'America/Winnipeg', label: 'Central Time — Winnipeg / Chicago (America/Winnipeg)' },
  { value: 'America/Edmonton', label: 'Mountain Time — Calgary / Denver (America/Edmonton)' },
  { value: 'America/Vancouver', label: 'Pacific Time — Vancouver / Los Angeles (America/Vancouver)' },
  { value: 'America/New_York', label: 'US Eastern (America/New_York)' },
  { value: 'America/Chicago', label: 'US Central (America/Chicago)' },
  { value: 'America/Los_Angeles', label: 'US Pacific (America/Los_Angeles)' },
  { value: 'Europe/London', label: 'UK / London (Europe/London)' },
  { value: 'Europe/Paris', label: 'Central Europe — Paris / Berlin (Europe/Paris)' },
  { value: 'Asia/Dubai', label: 'Gulf Standard Time — Dubai (Asia/Dubai)' },
  { value: 'Asia/Karachi', label: 'Pakistan Standard Time — Karachi / Lahore (Asia/Karachi)' },
  { value: 'Asia/Kolkata', label: 'India Standard Time — Mumbai / Delhi (Asia/Kolkata)' },
  { value: 'Asia/Singapore', label: 'Singapore / Malaysia (Asia/Singapore)' },
  { value: 'Australia/Sydney', label: 'Australia Eastern — Sydney (Australia/Sydney)' },
  { value: 'UTC', label: 'Coordinated Universal Time (UTC)' },
];

function getSafeTimezone(tz?: string): string {
  const candidate = tz?.trim() || 'America/Toronto';
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: candidate }).format();
    return candidate;
  } catch {
    return 'America/Toronto';
  }
}

function TagChipsEditor({
  label,
  values,
  onChange,
}: {
  label: string;
  values: string[];
  onChange: (values: string[]) => void;
}) {
  const [draft, setDraft] = useState('');
  const add = () => {
    if (draft.trim()) {
      onChange([...values, draft.trim()]);
      setDraft('');
    }
  };
  return (
    <div className="v3-field-group">
      <label>{label}</label>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 6 }}>
        {values.map((v, i) => (
          <span
            key={`${i}-${v}`}
            className="v3-metric-pill"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '5px 11px' }}
          >
            {v}
            <button
              type="button"
              onClick={() => onChange(values.filter((_, idx) => idx !== i))}
              aria-label={`Remove ${v}`}
              style={{ border: 'none', background: 'none', cursor: 'pointer', color: 'inherit', padding: 0 }}
            >
              ×
            </button>
          </span>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <input
          className="v3-field-input"
          placeholder={`Add ${label.toLowerCase()}…`}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              add();
            }
          }}
        />
        <button type="button" className="v3-pill-btn" disabled={!draft.trim()} onClick={add}>
          Add
        </button>
      </div>
    </div>
  );
}

export default function V3SettingsShell({ initialTab = 'profile' }: { initialTab?: SettingsTabId }) {
  const { state, dispatch, authUser, logout } = useAppContext();
  const [tab, setTab] = useState<SettingsTabId>(initialTab);

  // Voice picker state
  const [voices, setVoices] = useState<CartesiaVoice[]>([]);
  const [selectedVoiceId, setSelectedVoiceId] = useState(state.profile.voiceId || '');
  const [voiceError, setVoiceError] = useState('');
  const [savingVoiceId, setSavingVoiceId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [voicesLoaded, setVoicesLoaded] = useState(false);
  const voicesLoading = tab === 'voice' && !voicesLoaded && !voiceError;

  // Live coach clock
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (tab !== 'voice' || voicesLoaded) return;
    let cancelled = false;
    void fetchCartesiaVoices()
      .then((result) => {
        if (!cancelled) {
          setVoices(result.voices);
          setSelectedVoiceId(result.selectedVoiceId || '');
          setVoicesLoaded(true);
        }
      })
      .catch((err) => {
        if (!cancelled) setVoiceError(err instanceof Error ? err.message : 'Unable to load voices');
      });
    return () => {
      cancelled = true;
    };
  }, [tab, voicesLoaded]);

  const chooseVoice = async (voiceId: string) => {
    setVoiceError('');
    setSavingVoiceId(voiceId);
    try {
      const id = await selectCartesiaVoice(voiceId);
      setSelectedVoiceId(id);
      dispatch({ type: 'UPDATE_PROFILE', payload: { voiceId: id } });
    } catch (err) {
      setVoiceError(err instanceof Error ? err.message : 'Unable to save voice');
    } finally {
      setSavingVoiceId(null);
    }
  };

  const currentFontSize = state.profile.fontSize || 'medium';
  const handleFontSizeChange = (size: 'small' | 'medium' | 'large') => {
    dispatch({ type: 'UPDATE_PROFILE', payload: { fontSize: size } });
    if (typeof window !== 'undefined') {
      localStorage.setItem('preferred-font-size', size);
      document.documentElement.setAttribute('data-font-size', size);
    }
  };

  const currentTimezone = getSafeTimezone(state.profile.timezone);
  const handleTimezoneChange = (tz: string) => {
    dispatch({ type: 'UPDATE_PROFILE', payload: { timezone: getSafeTimezone(tz) } });
  };
  const detectDeviceTimezone = () => {
    try {
      const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (detected) handleTimezoneChange(detected);
    } catch { /* ignore */ }
  };

  const previewTime = new Date(nowMs).toLocaleTimeString('en-US', {
    timeZone: currentTimezone,
    hour: 'numeric',
    minute: '2-digit',
  });
  const hasCustomTimezone = !COMMON_TIMEZONES.some((t) => t.value === currentTimezone);

  const displayName = state.profile.name || authUser?.name || 'Your profile';
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase() || 'U';
  const isAdmin = authUser?.role === 'admin';
  const tierLabel = isAdmin
    ? 'Owner access'
    : ({ free: 'Free Plan', pro: 'Pro Plan', elite: 'Elite Plan' }[state.subscription.tier] || 'Free Plan');

  const selectedVoice = voices.find((v) => v.id === selectedVoiceId);
  const matchingVoices = voices.filter((v) =>
    `${v.name} ${v.description} ${v.country || ''}`.toLowerCase().includes(search.toLowerCase())
  );

  const navItems: { id: SettingsTabId; label: string; badge?: string }[] = [
    { id: 'profile', label: 'Profile' },
    { id: 'voice', label: 'Voice & calls' },
    { id: 'notifications', label: 'Notifications' },
    { id: 'appearance', label: 'Appearance' },
    {
      id: 'subscription',
      label: 'Subscription',
      badge: !isAdmin && state.subscription.tier === 'free' ? 'Upgrade' : undefined,
    },
    { id: 'privacy', label: 'Privacy & data' },
    { id: 'help', label: 'Help & support' },
  ];

  return (
    <div className="v3-page-shell settings-design" data-settings-tab={tab}>
      <header className="v3-page-header">
        <div className="v3-page-title-group">
          <h1>Profile &amp; settings</h1>
          <p>Changes save automatically.</p>
        </div>
        <div className="v3-page-header-right">
          {isAdmin && (
            <Link href="/admin" className="v3-pill-btn">
              Admin Command Center ↗
            </Link>
          )}
          <V3TopUtility />
        </div>
      </header>

      <div className="v3-settings-shell">
        {/* Left 224px Rail matching settings.png */}
        <aside className="v3-admin-rail">
          <div className="v3-admin-profile">
            <span className="v3-admin-avatar">{initials}</span>
            <div style={{ minWidth: 0 }}>
              <strong style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{displayName}</strong>
              <small>{tierLabel}</small>
            </div>
          </div>

          <div className="v3-admin-rail-label">SETTINGS</div>
          <nav className="v3-admin-rail-nav" aria-label="Settings sections">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`v3-admin-rail-btn${tab === item.id ? ' is-active' : ''}`}
                onClick={() => setTab(item.id)}
              >
                <span className="v3-settings-nav-icon" style={{ maskImage: `url(/images/figma/settings-${item.id}.svg)` }} aria-hidden="true" />
                <span>{item.label}</span>
                {item.badge && <span className="v3-upgrade-badge">{item.badge}</span>}
              </button>
            ))}
          </nav>

          <div style={{ borderTop: '1px solid var(--color-border)', marginTop: 14, paddingTop: 12 }}>
            <button
              type="button"
              className="v3-admin-rail-btn"
              style={{ color: '#EF4444' }}
              onClick={() => {
                if (confirm('Sign out of this account?')) void logout();
              }}
            >
              <span className="v3-settings-nav-icon" style={{ maskImage: 'url(/images/figma/settings-logout.svg)' }} aria-hidden="true" /><span>Sign out</span>
            </button>
          </div>
        </aside>

        {/* Right Main Card */}
        <main className="v3-settings-card">
          {tab === 'profile' && (
            <>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 500 }}>Profile</h2>
                <span className="v3-saved-pill">Changes save automatically</span>
              </div>

              <div className="settings-profile-identity">
                <span className="v3-admin-avatar" style={{ width: 56, height: 56, fontSize: '1.1rem' }}>
                  {state.profile.avatar ? <Image src={state.profile.avatar} width={64} height={64} alt="Profile photo" unoptimized /> : initials}
                </span>
                <div>
                  <strong style={{ display: 'block', fontSize: '1rem' }}>{displayName}</strong>
                  <small style={{ color: 'var(--color-text-secondary)', fontSize: '0.84rem' }}>{authUser?.email}</small>
                </div>
                <label className="settings-photo-button">Change photo<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{const file=e.target.files?.[0];if(!file)return;if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>140000){window.alert('Choose a PNG, JPEG or WebP photo smaller than 140 KB.');e.target.value='';return;}const reader=new FileReader();reader.onload=()=>{if(typeof reader.result==='string')dispatch({type:'UPDATE_PROFILE',payload:{avatar:reader.result}});};reader.readAsDataURL(file);e.target.value='';}} /></label>
                <button type="button" className="settings-photo-remove" disabled={!state.profile.avatar} onClick={()=>dispatch({type:'UPDATE_PROFILE',payload:{avatar:''}})}>Remove</button>
              </div>

              <div>
                <div className="v3-mono-label" style={{ marginBottom: 12 }}>PERSONAL INFO</div>
                <div className="v3-form-grid-2">
                  <div className="v3-field-group">
                    <label htmlFor="v3-profile-name">Full name</label>
                    <input
                      id="v3-profile-name"
                      className="v3-field-input"
                      autoComplete="name"
                      value={state.profile.name}
                      onChange={(e) => dispatch({ type: 'UPDATE_PROFILE', payload: { name: e.target.value } })}
                    />
                  </div>
                  <div className="v3-field-group">
                    <label htmlFor="v3-profile-email">Email</label>
                    <input
                      id="v3-profile-email"
                      className="v3-field-input"
                      value={authUser?.email || ''}
                      disabled
                      style={{ opacity: 0.7 }}
                    />
                  </div>
                </div>
              </div>

              <div className="v3-form-grid-2">
                <div className="v3-field-group"><label htmlFor="profile-timezone">Time zone</label><select id="profile-timezone" className="v3-field-input" value={currentTimezone} onChange={e=>handleTimezoneChange(e.target.value)}>{!COMMON_TIMEZONES.some(t=>t.value===currentTimezone)&&<option value={currentTimezone}>{currentTimezone}</option>}{COMMON_TIMEZONES.map(t=><option key={t.value} value={t.value}>{t.label}</option>)}</select></div>
                <div className="v3-field-group"><label htmlFor="profile-pronouns">Coach refers to you as</label><input id="profile-pronouns" className="v3-field-input" maxLength={80} placeholder="Your pronouns (optional)" value={state.profile.pronouns||''} onChange={e=>dispatch({type:'UPDATE_PROFILE',payload:{pronouns:e.target.value}})} /></div>
              </div>
              <details className="settings-about-you"><summary>About you &amp; coaching preferences</summary>
              <div className="v3-form-grid-2">
                <div className="v3-field-group">
                  <label htmlFor="profile-gender">Gender (optional)</label>
                  <input id="profile-gender" className="v3-field-input" autoComplete="sex" maxLength={80} value={state.profile.gender || ''} onChange={(e) => dispatch({ type: 'UPDATE_PROFILE', payload: { gender: e.target.value } })} />
                </div>
                <div className="v3-field-group">
                  <label htmlFor="profile-birthday">Birthday (optional)</label>
                  <input id="profile-birthday" className="v3-field-input" type="date" autoComplete="bday" min="1900-01-01" max={new Date().toISOString().slice(0, 10)} value={state.profile.birthday || ''} onChange={(e) => dispatch({ type: 'UPDATE_PROFILE', payload: { birthday: e.target.value } })} />
                </div>
              </div>

              <TagChipsEditor
                label="Core values"
                values={state.profile.values}
                onChange={(values) => dispatch({ type: 'UPDATE_PROFILE', payload: { values } })}
              />

              <TagChipsEditor
                label="Long-term goals"
                values={state.profile.longTermGoals}
                onChange={(longTermGoals) => dispatch({ type: 'UPDATE_PROFILE', payload: { longTermGoals } })}
              />

              <div className="v3-field-group">
                <label htmlFor="v3-coaching-prefs">Coaching style &amp; preferences</label>
                <textarea
                  id="v3-coaching-prefs"
                  className="v3-field-input"
                  rows={4}
                  placeholder="How would you like your coach to support and challenge you?"
                  value={state.profile.coachingPreferences}
                  onChange={(e) =>
                    dispatch({ type: 'UPDATE_PROFILE', payload: { coachingPreferences: e.target.value } })
                  }
                />
              </div>
              </details>
            </>
          )}

          {tab === 'voice' && (
            <>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 500 }}>Voice &amp; calls</h2>
                <Link href="/calls" className="v3-pill-btn">
                  Manage Call Schedules ↗
                </Link>
              </div>

              <div className="v3-field-group">
                <label>Coach time zone · Current coach time: {previewTime} ({currentTimezone})</label>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <select
                    aria-label="Coach time zone"
                    className="v3-field-input"
                    style={{ flex: 1, minWidth: 220 }}
                    value={currentTimezone}
                    onChange={(e) => handleTimezoneChange(e.target.value)}
                  >
                    {hasCustomTimezone && <option value={currentTimezone}>{currentTimezone}</option>}
                    {COMMON_TIMEZONES.map((tz) => (
                      <option key={tz.value} value={tz.value}>
                        {tz.label}
                      </option>
                    ))}
                  </select>
                  <button type="button" className="v3-pill-btn" onClick={detectDeviceTimezone}>
                    Use device time zone
                  </button>
                </div>
              </div>

              <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: 18 }}>
                <div className="v3-mono-label" style={{ marginBottom: 10 }}>COACH VOICE</div>
                <p style={{ fontSize: '0.86rem', color: 'var(--color-text-secondary)', marginBottom: 12 }}>
                  Current voice: <strong>{selectedVoice?.name || (voicesLoading ? 'Loading…' : 'Default voice')}</strong>
                </p>

                {voiceError && (
                  <p role="alert" style={{ color: '#DC2626', fontSize: '0.84rem' }}>
                    {voiceError}
                  </p>
                )}

                {voicesLoading ? (
                  <div className="v3-skel" style={{ height: 42, width: '100%' }} />
                ) : (
                  <>
                    <input
                      className="v3-field-input"
                      type="search"
                      placeholder="Search available voices…"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      style={{ marginBottom: 12 }}
                    />
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 10, maxHeight: 320, overflowY: 'auto' }}>
                      {matchingVoices.map((voice) => {
                        const isSel = selectedVoiceId === voice.id;
                        return (
                          <button
                            key={voice.id}
                            type="button"
                            disabled={savingVoiceId !== null}
                            onClick={() => void chooseVoice(voice.id)}
                            className="v3-task-row"
                            style={{
                              marginBottom: 0,
                              cursor: 'pointer',
                              textAlign: 'left',
                              borderColor: isSel ? '#4A9BE0' : undefined,
                            }}
                          >
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <strong style={{ display: 'block', fontSize: '0.86rem' }}>{voice.name}</strong>
                              <small style={{ color: 'var(--color-text-secondary)', fontSize: '0.75rem' }}>
                                {voice.description || voice.country || 'Voice'}
                              </small>
                            </div>
                            <span className="v3-mono-label">
                              {savingVoiceId === voice.id ? '…' : isSel ? '✓' : '+'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            </>
          )}

          {tab === 'notifications' && (
            <>
              <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 500 }}>Notifications</h2>
              <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.88rem', margin: 0 }}>
                Configure when BetterYou nudges you for daily check-ins, habits, and scheduled accountability calls.
              </p>
              <div className="v3-task-row">
                <div className="v3-task-text">
                  <strong>Scheduled accountability calls</strong>
                  <small style={{ display: 'block', color: 'var(--color-text-secondary)' }}>
                    Manage recurring morning &amp; evening voice calls.
                  </small>
                </div>
                <Link href="/calls" className="v3-pill-btn v3-pill-btn-navy">
                  Configure Calls ↗
                </Link>
              </div>
            </>
          )}

          {tab === 'appearance' && (
            <>
              <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 500 }}>Appearance</h2>
              <div className="v3-mono-label">THEME</div>
              <ThemeControl cards />
              <div className="v3-mono-label">TEXT SIZE</div>
              <div className="settings-choice-grid" role="group" aria-label="Text size">
                {(['small','medium','large'] as const).map(sz=><button type="button" key={sz} className="settings-choice-card" aria-pressed={currentFontSize===sz} onClick={()=>handleFontSizeChange(sz)}>
                  <span className={`settings-text-preview is-${sz}`} aria-hidden="true"><strong>Aa</strong><span>Your next step starts here.</span></span>
                  <span className="settings-choice-label"><i/>{sz==='medium'?'Default':sz==='small'?'Small':'Large'}</span>
                  <small>{sz==='medium'?'Recommended':sz==='small'?'More content at a glance':'Easier to read'}</small>
                </button>)}
              </div>

            </>
          )}

          {tab === 'subscription' && (
            <>
              <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 500 }}>Subscription</h2>
              <div className="v3-task-row" style={{ flexWrap: 'wrap' }}>
                <div className="v3-task-text">
                  <strong>{tierLabel}</strong>
                  <small style={{ display: 'block', color: 'var(--color-text-secondary)' }}>
                    {isAdmin
                      ? 'All features included with Owner access.'
                      : state.subscription.tier === 'free'
                        ? 'Upgrade to unlock unlimited coaching, voice calls, and full memory.'
                        : 'Manage your active subscription and billing.'}
                  </small>
                </div>
                {!isAdmin && (
                  <Link href="/subscribe" className="v3-pill-btn v3-pill-btn-navy">
                    {state.subscription.tier === 'free' ? 'Upgrade Plan' : 'Manage Plan'}
                  </Link>
                )}
              </div>
            </>
          )}

          {tab === 'privacy' && (
            <>
              <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 500 }}>Privacy &amp; data</h2>
              <div className="v3-task-row" style={{ flexWrap: 'wrap' }}>
                <div className="v3-task-text">
                  <strong>Clear chat history</strong>
                  <small style={{ display: 'block', color: 'var(--color-text-secondary)' }}>
                    Permanently remove your past coaching conversations.
                  </small>
                </div>
                <button
                  type="button"
                  className="v3-pill-btn"
                  onClick={() => {
                    if (confirm('Clear all chat history? This cannot be undone.')) {
                      dispatch({ type: 'CLEAR_CHAT' });
                    }
                  }}
                >
                  Clear chats
                </button>
              </div>
              <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: 16 }}>
                <DeleteAccount />
              </div>
            </>
          )}

          {tab === 'help' && (
            <>
              <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 500 }}>Help &amp; support</h2>
              <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.88rem', margin: 0 }}>
                Need assistance with BetterYou, voice calls, or your subscription?
              </p>
              <div>
                <Link href="/help" className="v3-pill-btn v3-pill-btn-navy">
                  Open Help Center ↗
                </Link>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}

