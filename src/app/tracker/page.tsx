'use client';

import { useState } from 'react';
import { useAppContext } from '@/context/AppContext';
import { getToday } from '@/lib/storage';
import { DayStatus } from '@/lib/types';
import V3TopUtility from '@/components/V3TopUtility';

const GOAL_COLORS = [
  '#22C55E', '#4A9BE0', '#F05A3C', '#8B5CF6', '#F59E0B', '#14B8A6', '#EC4899', '#0D1B2A',
];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function buildRangeDates(anchorDate: string, count: number): string[] {
  const end = new Date(anchorDate + 'T00:00:00');
  const dates: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(end);
    d.setDate(end.getDate() - i);
    dates.push(d.toISOString().split('T')[0]);
  }
  return dates;
}

function formatShortDate(dateStr: string) {
  const d = new Date(dateStr + 'T00:00:00');
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

export default function TrackerPage() {
  const { state, dispatch } = useAppContext();
  const [anchorDate, setAnchorDate] = useState(getToday());
  const [rangeMode, setRangeMode] = useState<'week' | 'month'>('month'); // month shows 21-day pill bar matching V3 Figma
  const [showAddGoal, setShowAddGoal] = useState(false);
  const [showReview, setShowReview] = useState(false);
  const [newGoalName, setNewGoalName] = useState('');
  const [newGoalColor, setNewGoalColor] = useState(GOAL_COLORS[0]);

  const today = getToday();
  const dayCount = rangeMode === 'week' ? 7 : 21;
  const rangeDates = buildRangeDates(anchorDate, dayCount);

  const shiftRange = (direction: number) => {
    const d = new Date(anchorDate + 'T00:00:00');
    d.setDate(d.getDate() + (rangeMode === 'week' ? 7 : 14) * direction);
    setAnchorDate(d.toISOString().split('T')[0]);
  };

  const handleAddGoal = () => {
    if (!newGoalName.trim()) return;
    dispatch({ type: 'ADD_GOAL', payload: { name: newGoalName.trim(), color: newGoalColor } });
    setNewGoalName('');
    setNewGoalColor(GOAL_COLORS[(state.goals.length + 1) % GOAL_COLORS.length]);
    setShowAddGoal(false);
  };

  const getEntryStatus = (goalId: string, date: string): DayStatus =>
    state.goalEntries.find((e) => e.goalId === goalId && e.date === date)?.status || 'none';

  const cycleStatus = (goalId: string, date: string) => {
    const current = getEntryStatus(goalId, date);
    const next: DayStatus =
      current === 'none' ? 'yes' : current === 'yes' ? 'no' : current === 'no' ? 'skip' : 'none';
    dispatch({ type: 'SET_GOAL_STATUS', payload: { goalId, date, status: next } });
  };

  const computeStats = (goalId: string, dates: string[]) => {
    const done = dates.filter((d) => getEntryStatus(goalId, d) === 'yes').length;
    const missed = dates.filter((d) => getEntryStatus(goalId, d) === 'no').length;
    const pct = dates.length > 0 ? Math.round((done / dates.length) * 100) : 0;
    return { done, missed, pct };
  };

  const week7 = buildRangeDates(today, 7);
  const totalPossible7 = state.goals.length * 7;
  const totalDone7 = state.goals.reduce(
    (sum, g) => sum + week7.filter((d) => getEntryStatus(g.id, d) === 'yes').length,
    0
  );
  const weeklyPct = totalPossible7 > 0 ? Math.round((totalDone7 / totalPossible7) * 100) : 0;

  return (
    <div className="v3-page-shell">
      {/* Header */}
      <header className="v3-page-header">
        <div className="v3-page-title-group">
          <h1>Habit Tracker</h1>
          <p>Build the habits. Become the standard.</p>
        </div>
        <div className="v3-page-header-right">
          <button type="button" className="v3-pill-btn" onClick={() => setShowReview(true)}>
            Weekly review ↗
          </button>
          <button type="button" className="v3-pill-btn v3-pill-btn-navy" onClick={() => setShowAddGoal(true)}>
            New Habit +
          </button>
          <V3TopUtility />
        </div>
      </header>

      {/* Main V3 Tracker Card */}
      <section className="v3-tracker-card">
        <div className="v3-tracker-toolbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <div className="v3-segmented" role="tablist" aria-label="Tracker range">
              <button
                type="button"
                role="tab"
                aria-selected={rangeMode === 'week'}
                className={rangeMode === 'week' ? 'is-active' : ''}
                onClick={() => setRangeMode('week')}
              >
                Week
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={rangeMode === 'month'}
                className={rangeMode === 'month' ? 'is-active' : ''}
                onClick={() => setRangeMode('month')}
              >
                21 Days
              </button>
            </div>

            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <button type="button" className="v3-icon-btn-sm" aria-label="Previous range" onClick={() => shiftRange(-1)}>
                ‹
              </button>
              <span className="v3-mono-label">
                {formatShortDate(rangeDates[0])} – {formatShortDate(rangeDates[rangeDates.length - 1])}
              </span>
              <button type="button" className="v3-icon-btn-sm" aria-label="Next range" onClick={() => shiftRange(1)}>
                ›
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: '0.78rem', color: 'var(--color-text-secondary)' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <i style={{ width: 10, height: 10, borderRadius: 3, background: '#22C55E', display: 'inline-block' }} /> Done
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <i style={{ width: 10, height: 10, borderRadius: 3, background: '#EF4444', display: 'inline-block' }} /> Missed
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <i style={{ width: 10, height: 10, borderRadius: 3, background: '#EAE7E1', display: 'inline-block' }} /> Upcoming
            </span>
          </div>
        </div>

        {state.goals.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '48px 16px' }}>
            <h2 style={{ fontSize: '1.15rem', marginBottom: 6 }}>No habits yet</h2>
            <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.88rem', marginBottom: 18 }}>
              Start tracking what matters. Add your first habit to build momentum.
            </p>
            <button type="button" className="v3-pill-btn v3-pill-btn-navy" onClick={() => setShowAddGoal(true)}>
              + Add habit
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {state.goals.map((goal) => {
              const stats = computeStats(goal.id, rangeDates);
              return (
                <div key={goal.id} className="v3-habit-row">
                  <div className="v3-habit-meta">
                    <span className="v3-habit-badge" style={{ background: goal.color }}>
                      {goal.name.slice(0, 1).toUpperCase()}
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <strong>{goal.name}</strong>
                      <small>
                        {stats.done}/{dayCount} days · {stats.pct}%
                      </small>
                    </div>
                  </div>

                  <div
                    className="v3-pill-bar"
                    style={{ gridTemplateColumns: `repeat(${dayCount}, minmax(0, 1fr))` }}
                  >
                    {rangeDates.map((date) => {
                      const status = getEntryStatus(goal.id, date);
                      const d = new Date(date + 'T00:00:00');
                      const isToday = date === today;
                      return (
                        <button
                          key={date}
                          type="button"
                          className={`v3-day-pill${status === 'yes' ? ' is-yes' : status === 'no' ? ' is-no' : status === 'skip' ? ' is-skip' : ''}${isToday ? ' is-today' : ''}`}
                          onClick={() => cycleStatus(goal.id, date)}
                          title={`${formatShortDate(date)} — click to mark Done / Missed / Rest`}
                          aria-label={`${goal.name} on ${date}: ${status}`}
                        >
                          {rangeMode === 'week' ? d.getDate() : status === 'yes' ? '✓' : status === 'no' ? '×' : ''}
                        </button>
                      );
                    })}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className="v3-metric-pill">{stats.pct}%</span>
                    <button
                      type="button"
                      className="v3-task-del"
                      title="Remove habit"
                      aria-label={`Remove ${goal.name}`}
                      onClick={() => dispatch({ type: 'REMOVE_GOAL', payload: goal.id })}
                    >
                      ✕
                    </button>
                  </div>
                </div>
              );
            })}

            <button type="button" className="v3-dashed-add-card" onClick={() => setShowAddGoal(true)}>
              + Add habit
            </button>
          </div>
        )}
      </section>

      {/* Add Habit Modal */}
      {showAddGoal && (
        <div className="modal-overlay" onClick={() => setShowAddGoal(false)}>
          <div className="tracker-add-modal" onClick={(e) => e.stopPropagation()} style={{ borderRadius: 20 }}>
            <h3 style={{ marginBottom: 14 }}>New Habit</h3>
            <div className="v3-field-group" style={{ marginBottom: 14 }}>
              <label htmlFor="v3-habit-name">Habit name</label>
              <input
                id="v3-habit-name"
                className="v3-field-input"
                type="text"
                placeholder="e.g. Exercise, Read 20 min, Meditate"
                value={newGoalName}
                onChange={(e) => setNewGoalName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAddGoal();
                }}
                autoFocus
              />
            </div>
            <div className="v3-field-group" style={{ marginBottom: 18 }}>
              <label>Color badge</label>
              <div className="tracker-color-picker">
                {GOAL_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    className={`tracker-color-swatch${newGoalColor === color ? ' selected' : ''}`}
                    style={{ background: color }}
                    onClick={() => setNewGoalColor(color)}
                    aria-label={`Select color ${color}`}
                  />
                ))}
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="v3-pill-btn" onClick={() => setShowAddGoal(false)}>
                Cancel
              </button>
              <button
                type="button"
                className="v3-pill-btn v3-pill-btn-navy"
                onClick={handleAddGoal}
                disabled={!newGoalName.trim()}
              >
                Add Habit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Weekly Review Modal */}
      {showReview && (
        <div className="modal-overlay" onClick={() => setShowReview(false)}>
          <div className="tracker-add-modal" onClick={(e) => e.stopPropagation()} style={{ borderRadius: 20, maxWidth: 480 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0 }}>Weekly Review</h3>
              <span className="v3-metric-pill">{weeklyPct}% overall</span>
            </div>
            <p style={{ fontSize: '0.86rem', color: 'var(--color-text-secondary)', marginBottom: 16 }}>
              Last 7 days ({formatShortDate(week7[0])} – {formatShortDate(week7[6])}): {totalDone7} of {totalPossible7} habit check-ins completed.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 18 }}>
              {state.goals.map((g) => {
                const st = computeStats(g.id, week7);
                return (
                  <div key={g.id} className="v3-task-row" style={{ marginBottom: 0 }}>
                    <span className="v3-habit-badge" style={{ width: 28, height: 28, borderRadius: 8, background: g.color, fontSize: '0.75rem' }}>
                      {g.name.slice(0, 1).toUpperCase()}
                    </span>
                    <span className="v3-task-text">{g.name}</span>
                    <span className="v3-mono-label">{st.done}/7 ({st.pct}%)</span>
                  </div>
                );
              })}
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" className="v3-pill-btn v3-pill-btn-navy" onClick={() => setShowReview(false)}>
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
