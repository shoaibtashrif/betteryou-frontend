'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { useAppContext } from '@/context/AppContext';
import { callSchedulesApi, CallSchedule, CallSchedules } from '@/lib/outboundCalls';
import V3TopUtility from './V3TopUtility';
import V4Dialog from './V4Dialog';
import {zonedSchedule} from '@/lib/zonedSchedule';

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
const clock = (iso: string, timeZone: string) => new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', timeZone });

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
  const [reason,setReason]=useState('');
  const timezone=state.profile.timezone||'America/Toronto';
  useEffect(()=>{if(new URLSearchParams(window.location.search).get('tab')==='history')setTab('history');},[]);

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
  const hasCallActivity = upcoming.length > 0 || history.length > 0;

  const selectedInstant=zonedSchedule(date,time,timezone);
  const past = repeat === 'once' && (!selectedInstant || selectedInstant.getTime() <= now);

  const answeredCount = history.filter((s) => s.status === 'accepted' || s.status === 'answered' || s.status === 'completed').length;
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
        reason,
        time,
        weekdays: repeats,
        dueAt: repeats.length ? undefined : selectedInstant?.toISOString(),
        timezone,
        goalId: goal || null,
      });
      setSuccess('Your call schedule is saved.');
      setShowModal(false);
    });
  };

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
      {hasCallActivity && <section className="v3-kpi-grid-3">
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
      </section>}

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
          ) : upcoming.length === 0 && hasCallActivity ? (<div className="v3-call-schedule-card"><h2>No upcoming calls</h2><p>Your past calls are available in History.</p><button className="v3-pill-btn" onClick={()=>setShowModal(true)}>Schedule a call</button></div>) : upcoming.length === 0 ? (
            <div className="v3-calls-empty-card">
              <div className="v3-calls-empty-icon" aria-hidden="true">◷</div>
              <h2>Set a moment to check in</h2>
              <p>Choose a time for BetterYou to call and help you follow through.</p>
              <button type="button" className="v3-pill-btn v3-pill-btn-navy" onClick={() => setShowModal(true)}>
                Schedule your first call
              </button>
              <div className="v3-calls-how-grid" aria-label="How accountability calls work">
                <div><strong>1. Pick a time</strong><span>Choose a morning, evening, or custom check-in.</span></div>
                <div><strong>2. Get a reminder</strong><span>Keep BetterYou open so your browser can receive the call.</span></div>
                <div><strong>3. Talk it through</strong><span>Your coach helps you reflect and take the next step.</span></div>
              </div>
            </div>
          ) : (
            upcoming.map((s) => {
              const dueDay = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(new Intl.DateTimeFormat('en-US',{weekday:'short',timeZone:s.timezone}).format(new Date(s.dueAt)));
              const activeDays = s.weekdays && s.weekdays.length > 0 ? s.weekdays : [dueDay];
              return (
                <article key={s.id} className="v3-call-schedule-card">
                  <div className="v3-call-schedule-top">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <Image className="v3-call-art" width={48} height={48} alt="" src={Number(new Intl.DateTimeFormat('en-US',{hour:'numeric',hourCycle:'h23',timeZone:s.timezone}).format(new Date(s.dueAt))) < 12 ? '/images/figma/morning.png' : '/images/figma/evening.png'} />
                      <div>
                        <strong style={{ display: 'block', fontSize: '1.02rem' }}>{s.title}</strong>
                        <small style={{ color: 'var(--color-text-secondary)', fontSize: '0.82rem' }}>
                          {clock(s.dueAt,s.timezone)} · {s.weekdays?.length ? 'Repeating schedule' : 'One-time check-in'}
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
        <div className="v3-call-schedule-card v4-call-history">
          {history.length === 0 ? (
            <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.88rem', margin: 0 }}>
              No past calls recorded yet.
            </p>
          ) : (
            history.map((s) => (
              <div key={s.id} className="v3-task-row" style={{ marginBottom: 0 }}>
                <span className="v3-task-text">
                  <strong>{s.title}</strong>
                  <small style={{ display: 'block', color: 'var(--color-text-secondary)' }}>
                    {new Date(s.dueAt).toLocaleString([], {timeZone:s.timezone})} · {s.timezone}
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

      {/* Schedule Call Modal */}
      {showModal && (
        <V4Dialog title="New check-in call" onClose={() => {if(!busy)setShowModal(false);}}>
          <form
            className="v4-call-form"
            onSubmit={handleSubmit}
          >
            <p className="v4-muted">BetterYou will ring you at this time. Time zone: {timezone}.</p>
            <label className="v4-field">Call name<input className="v3-field-input" required maxLength={200} value={title} onChange={e=>setTitle(e.target.value)} /></label>
            <label className="v4-field">Reason for call<input className="v3-field-input" maxLength={1000} value={reason} onChange={e=>setReason(e.target.value)} placeholder="e.g. Help me start my morning routine" /></label>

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

            <label className="v4-field">Length<select className="v3-field-input" disabled><option>Until you end the call</option></select><small>Fixed call lengths are not available yet.</small></label>
            <fieldset className="v4-picker"><legend>How should BetterYou reach you?</legend><span className="v3-pill-btn">Voice call</span><button type="button" disabled title="Scheduled chat messages are not available yet" style={{width:'auto',fontSize:13,padding:10}}>Chat message</button></fieldset>
            {error&&<p role="alert">{error}</p>}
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
                Choose a valid future time in your selected time zone. Daylight-saving gaps are unavailable.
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
        </V4Dialog>
      )}
    </div>
  );
}
