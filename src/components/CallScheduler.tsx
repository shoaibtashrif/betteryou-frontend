'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { useAppContext } from '@/context/AppContext';
import { callSchedulesApi, CallSchedule, CallSchedules } from '@/lib/outboundCalls';
import V3TopUtility from './V3TopUtility';

const WEEKDAYS_UI = [
  { label: 'SUN', id: 0 },
  { label: 'MON', id: 1 },
  { label: 'TUE', id: 2 },
  { label: 'WED', id: 3 },
  { label: 'THU', id: 4 },
  { label: 'FRI', id: 5 },
  { label: 'SAT', id: 6 },
];

const dateKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const clock = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

export default function CallScheduler() {
  const { state } = useAppContext();
  const [data, setData] = useState<CallSchedules>();
  const [now, setNow] = useState(() => Date.now());
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<'schedules' | 'history'>('schedules');
  const [showModal, setShowModal] = useState(false);

  // New schedule form state
  const [date, setDate] = useState(() => {
    const next = new Date();
    next.setDate(next.getDate() + 1);
    return dateKey(next);
  });
  const [time, setTime] = useState('07:00');
  const [kind, setKind] = useState<'morning' | 'evening' | 'custom'>('morning');
  const [title, setTitle] = useState('Morning Check-in');
  const [repeat, setRepeat] = useState<'once' | 'daily' | 'weekdays' | 'custom'>('weekdays');
  const [weekdays, setWeekdays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [goal, setGoal] = useState('');

  useEffect(() => {
    let alive = true;
    const load = () => {
      if (document.visibilityState === 'hidden') return;
      void callSchedulesApi()
        .then((d) => {
          if (alive) {
            setData(d);
            setNow(Date.now());
            setError('');
          }
        })
        .catch((e) => {
          if (alive) setError(e instanceof Error ? e.message : 'Unable to load calls');
        });
    };
    load();
    const timer = setInterval(load, 30000);
    document.addEventListener('visibilitychange', load);
    return () => {
      alive = false;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', load);
    };
  }, []);

  const refresh = async () => {
    setData(await callSchedulesApi());
  };

  const perform = async (action: () => Promise<void>) => {
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      await action();
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const applyPreset = (value: 'morning' | 'evening' | 'custom') => {
    setKind(value);
    setTitle(value === 'morning' ? 'Morning Check-in' : value === 'evening' ? 'Evening Review' : 'My Check-in');
    setTime(value === 'morning' ? '07:00' : value === 'evening' ? '20:00' : '12:00');
  };

  const repeats =
    repeat === 'daily'
      ? [0, 1, 2, 3, 4, 5, 6]
      : repeat === 'weekdays'
        ? [1, 2, 3, 4, 5]
        : repeat === 'custom'
          ? weekdays
          : [];

  const upcoming = (data?.schedules || [])
    .filter((s) => s.status === 'scheduled')
    .sort((a, b) => Date.parse(a.dueAt) - Date.parse(b.dueAt));

  const history = (data?.schedules || [])
    .filter((s) => s.status !== 'scheduled')
    .sort((a, b) => Date.parse(b.dueAt) - Date.parse(a.dueAt));

  const past = repeat === 'once' && !!date && !!time && new Date(date + 'T' + time) <= new Date();

  const answeredCount = history.filter((s) => s.status === 'answered' || s.status === 'completed').length;
  const completionRate = history.length > 0 ? Math.round((answeredCount / history.length) * 100) : 0;
  const weekStartMs = now - 7 * 86400_000;
  const callsThisWeek = (data?.schedules || []).filter((s) => Date.parse(s.dueAt) >= weekStartMs && Date.parse(s.dueAt) <= now).length;

  const cancel = (s: CallSchedule) => {
    if (!window.confirm(s.ruleId ? 'Cancel this repeating call and its future check-ins?' : 'Cancel this call?')) {
      return;
    }
    void perform(async () => {
      await callSchedulesApi('/' + s.id + '/dismiss', 'POST', { cancelSeries: true });
      setSuccess('Call schedule cancelled.');
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (past || !date || !time || (repeat === 'custom' && !weekdays.length)) return;
    void perform(async () => {
      if (!data?.enabled) await callSchedulesApi('/preferences', 'PUT', { enabled: true });
      await callSchedulesApi('', 'POST', {
        title,
        time,
        weekdays: repeats,
        dueAt: repeats.length ? undefined : new Date(date + 'T' + time + ':00').toISOString(),
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        goalId: goal || null,
      });
      setSuccess('Your call schedule is saved.');
      setShowModal(false);
    });
  };

  const donutRadius = 32;
  const donutCirc = 2 * Math.PI * donutRadius;
  const donutOffset = donutCirc - (completionRate / 100) * donutCirc;

  return (
    <div className="v3-page-shell">
      {/* Header */}
      <header className="v3-page-header">
        <div className="v3-page-title-group">
          <h1>Accountability Calls</h1>
          <p>Scheduled voice check-ins with your coach at the moments that matter.</p>
        </div>
        <div className="v3-page-header-right">
          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              fontSize: '0.84rem',
              padding: '7px 14px',
              borderRadius: 999,
              border: '1px solid var(--color-border)',
              background: 'var(--color-surface)',
              cursor: 'pointer',
            }}
          >
            <input
              type="checkbox"
              role="switch"
              aria-label="Enable scheduled calls"
              checked={data?.enabled || false}
              disabled={!data || busy}
              onChange={(e) => {
                const enabled = e.target.checked;
                void perform(async () => {
                  await callSchedulesApi('/preferences', 'PUT', { enabled });
                });
              }}
            />
            <span>Calls {data?.enabled ? 'On' : 'Off'}</span>
          </label>
          <button type="button" className="v3-pill-btn v3-pill-btn-navy" onClick={() => setShowModal(true)}>
            Schedule Call +
          </button>
          <V3TopUtility />
        </div>
      </header>

      {error && (
        <div role="alert" className="v3-task-row" style={{ borderColor: '#EF4444', color: '#DC2626' }}>
          <span className="v3-task-text">{error}</span>
          <button type="button" className="v3-pill-btn" onClick={() => void perform(async () => {})}>
            Retry
          </button>
        </div>
      )}
      {success && (
        <div role="status" className="v3-task-row" style={{ borderColor: '#22C55E', color: '#15803D' }}>
          <span className="v3-task-text">✓ {success}</span>
        </div>
      )}

      {/* 3 Top KPI Cards */}
      <section className="v3-kpi-grid-3">
        <div className="v3-metric-card">
          <div className="v3-metric-head">
            <span className="v3-metric-icon">📞</span>
            <span>Calls this week</span>
          </div>
          <strong>{callsThisWeek}</strong>
          <span className="v3-metric-pill">{data?.enabled ? 'Calls enabled' : 'Calls paused'}</span>
        </div>
        <div className="v3-metric-card">
          <div className="v3-metric-head">
            <span className="v3-metric-icon">📅</span>
            <span>Active schedules</span>
          </div>
          <strong>{upcoming.length}</strong>
          <span className="v3-metric-pill">Upcoming check-ins</span>
        </div>
        <div className="v3-metric-card">
          <div className="v3-metric-head">
            <span className="v3-metric-icon">✓</span>
            <span>Completion rate</span>
          </div>
          <strong>{completionRate}%</strong>
          <span className="v3-metric-pill">{answeredCount} answered</span>
        </div>
      </section>

      {/* Schedules | History Segmented Toggle */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div className="v3-segmented" role="tablist" aria-label="Call views">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'schedules'}
            className={tab === 'schedules' ? 'is-active' : ''}
            onClick={() => setTab('schedules')}
          >
            Schedules ({upcoming.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'history'}
            className={tab === 'history' ? 'is-active' : ''}
            onClick={() => setTab('history')}
          >
            History ({history.length})
          </button>
        </div>
        <span style={{ fontSize: '0.78rem', color: 'var(--color-text-secondary)' }}>
          Keep BetterYou open in your browser to receive scheduled web calls.
        </span>
      </div>

      {/* Schedules List */}
      {tab === 'schedules' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {!data ? (
            <div className="v3-call-schedule-card">
              <div className="v3-skel" style={{ height: 22, width: '36%' }} />
              <div className="v3-skel" style={{ height: 38, width: '100%' }} />
            </div>
          ) : upcoming.length === 0 ? (
            <div className="v3-call-schedule-card" style={{ textAlign: 'center', padding: '36px 20px' }}>
              <strong style={{ fontSize: '1.05rem' }}>No active call schedules yet</strong>
              <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.88rem', margin: '4px 0 12px' }}>
                Set up a Morning Check-in or Evening Review so your coach keeps you locked in.
              </p>
              <div>
                <button type="button" className="v3-pill-btn v3-pill-btn-navy" onClick={() => setShowModal(true)}>
                  Schedule your first call +
                </button>
              </div>
            </div>
          ) : (
            upcoming.map((s) => {
              const dueDay = new Date(s.dueAt).getDay();
              const activeDays = s.weekdays && s.weekdays.length > 0 ? s.weekdays : [dueDay];
              return (
                <article key={s.id} className="v3-call-schedule-card">
                  <div className="v3-call-schedule-top">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <Image className="v3-call-art" width={48} height={48} alt="" src={new Date(s.dueAt).getHours() < 12 ? '/images/figma/morning.png' : '/images/figma/evening.png'} />
                      <div>
                        <strong style={{ display: 'block', fontSize: '1.02rem' }}>{s.title}</strong>
                        <small style={{ color: 'var(--color-text-secondary)', fontSize: '0.82rem' }}>
                          {clock(s.dueAt)} · {s.weekdays?.length ? 'Repeating schedule' : 'One-time check-in'}
                        </small>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span className="v3-status-badge">• Active</span>
                      <button
                        type="button"
                        className="v3-pill-btn"
                        disabled={busy}
                        onClick={() => cancel(s)}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>

                  <div className="v3-weekday-pills" aria-label="Active weekdays">
                    {WEEKDAYS_UI.map((wd) => (
                      <span
                        key={wd.label}
                        className={`v3-weekday-pill${activeDays.includes(wd.id) ? ' is-active' : ''}`}
                      >
                        {wd.label}
                      </span>
                    ))}
                  </div>
                </article>
              );
            })
          )}

          <button type="button" className="v3-dashed-add-card" onClick={() => setShowModal(true)}>
            + Add Another Schedule
          </button>
        </div>
      ) : (
        <div className="v3-call-schedule-card">
          {history.length === 0 ? (
            <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.88rem', margin: 0 }}>
              No past calls recorded yet.
            </p>
          ) : (
            history.slice(0, 20).map((s) => (
              <div key={s.id} className="v3-task-row" style={{ marginBottom: 0 }}>
                <span className="v3-task-text">
                  <strong>{s.title}</strong>
                  <small style={{ display: 'block', color: 'var(--color-text-secondary)' }}>
                    {new Date(s.dueAt).toLocaleString()}
                  </small>
                </span>
                <span className="v3-metric-pill" style={{ textTransform: 'capitalize' }}>
                  {s.status}
                </span>
              </div>
            ))
          )}
        </div>
      )}

      {/* Bottom 3 Analytics Cards */}
      <section className="v3-kpi-grid-3">
        <div className="v3-metric-card">
          <span className="v3-mono-label">CALLS THIS WEEK</span>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 74, marginTop: 8 }}>
            {WEEKDAYS_UI.map((wd) => {
              const count = (data?.schedules || []).filter((s) => new Date(s.dueAt).getDay() === wd.id).length;
              const h = Math.max(12, Math.min(64, count * 24 + 12));
              return (
                <div key={wd.label} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                  <div
                    style={{
                      width: '100%',
                      maxWidth: 20,
                      height: h,
                      borderRadius: 6,
                      background: count > 0 ? '#4A9BE0' : 'var(--color-border)',
                    }}
                  />
                  <span style={{ fontSize: '0.64rem', color: 'var(--color-text-muted)' }}>{wd.label[0]}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="v3-metric-card">
          <span className="v3-mono-label">ANSWER RATE</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 6 }}>
            <svg width="80" height="80" viewBox="0 0 80 80">
              <circle cx="40" cy="40" r={donutRadius} fill="none" stroke="var(--color-border)" strokeWidth="8" />
              <circle
                cx="40"
                cy="40"
                r={donutRadius}
                fill="none"
                stroke="#22C55E"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={donutCirc}
                strokeDashoffset={donutOffset}
                transform="rotate(-90 40 40)"
              />
              <text x="40" y="44" textAnchor="middle" fontSize="14" fontWeight="600" fill="currentColor">
                {completionRate}%
              </text>
            </svg>
            <div>
              <strong style={{ fontSize: '1.1rem' }}>{answeredCount} answered</strong>
              <small style={{ display: 'block', color: 'var(--color-text-secondary)', fontSize: '0.78rem' }}>
                out of {history.length} past calls
              </small>
            </div>
          </div>
        </div>

        <div className="v3-metric-card">
          <span className="v3-mono-label">CALL STREAK</span>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 18 }}>
            {WEEKDAYS_UI.map((wd) => {
              const hasCall = upcoming.some(
                (s) => (s.weekdays && s.weekdays.includes(wd.id)) || new Date(s.dueAt).getDay() === wd.id
              );
              return (
                <div key={wd.label} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                  <span
                    style={{
                      width: 16,
                      height: 16,
                      borderRadius: '50%',
                      background: hasCall ? '#4A9BE0' : 'var(--color-border)',
                      display: 'inline-block',
                    }}
                  />
                  <span style={{ fontSize: '0.68rem', color: 'var(--color-text-muted)' }}>{wd.label[0]}</span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Schedule Call Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <form
            className="tracker-add-modal"
            style={{ borderRadius: 20, maxWidth: 480, width: '92%' }}
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSubmit}
          >
            <h3 style={{ marginBottom: 12 }}>Schedule Accountability Call</h3>

            <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
              {(['morning', 'evening', 'custom'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  className={`v3-pill-btn${kind === p ? ' v3-pill-btn-navy' : ''}`}
                  onClick={() => applyPreset(p)}
                  style={{ textTransform: 'capitalize' }}
                >
                  {p === 'morning' ? '☀ Morning' : p === 'evening' ? '☾ Evening' : '📞 Custom'}
                </button>
              ))}
            </div>

            <div className="v3-form-grid-2" style={{ marginBottom: 12 }}>
              <div className="v3-field-group">
                <label>Call time</label>
                <input
                  type="time"
                  className="v3-field-input"
                  required
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                />
              </div>
              <div className="v3-field-group">
                <label>How often</label>
                <select
                  className="v3-field-input"
                  value={repeat}
                  onChange={(e) => setRepeat(e.target.value as 'once' | 'daily' | 'weekdays' | 'custom')}
                >
                  <option value="weekdays">Weekdays (Mon–Fri)</option>
                  <option value="daily">Every day</option>
                  <option value="once">Just once</option>
                  <option value="custom">Choose days</option>
                </select>
              </div>
            </div>

            {repeat === 'once' && (
              <div className="v3-field-group" style={{ marginBottom: 12 }}>
                <label>Date</label>
                <input
                  type="date"
                  className="v3-field-input"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>
            )}

            {repeat === 'custom' && (
              <div className="v3-weekday-pills" style={{ marginBottom: 12 }}>
                {WEEKDAYS_UI.map((wd) => {
                  const active = weekdays.includes(wd.id);
                  return (
                    <button
                      key={wd.label}
                      type="button"
                      className={`v3-weekday-pill${active ? ' is-active' : ''}`}
                      style={{ border: 'none', cursor: 'pointer' }}
                      onClick={() =>
                        setWeekdays((prev) =>
                          prev.includes(wd.id) ? prev.filter((n) => n !== wd.id) : [...prev, wd.id]
                        )
                      }
                    >
                      {wd.label}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="v3-field-group" style={{ marginBottom: 12 }}>
              <label>Topic</label>
              <input
                type="text"
                className="v3-field-input"
                required
                maxLength={200}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Morning Check-in"
              />
            </div>

            <div className="v3-field-group" style={{ marginBottom: 16 }}>
              <label>Link to habit (optional)</label>
              <select className="v3-field-input" value={goal} onChange={(e) => setGoal(e.target.value)}>
                <option value="">Always call me</option>
                {state.goals.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>

            {past && (
              <p style={{ color: '#DC2626', fontSize: '0.82rem', marginBottom: 10 }}>
                That time has passed. Choose a future date or time.
              </p>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="v3-pill-btn" onClick={() => setShowModal(false)}>
                Cancel
              </button>
              <button
                type="submit"
                className="v3-pill-btn v3-pill-btn-navy"
                disabled={busy || !title.trim() || past || (repeat === 'custom' && !weekdays.length)}
              >
                {busy ? 'Saving…' : 'Save Schedule'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
