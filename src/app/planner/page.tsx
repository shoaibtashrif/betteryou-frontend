'use client';

import { useEffect, useMemo, useState } from 'react';
import { useLocalDraft } from '@/lib/useLocalDraft';
import { useAppContext } from '@/context/AppContext';
import { getToday, getWeekDates } from '@/lib/storage';
import V3TopUtility from '@/components/V3TopUtility';

const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const HOURS = Array.from({ length: 15 }, (_, i) => i + 7); // 7 AM .. 9 PM

interface ExtraTask {
  id: string;
  text: string;
  completed: boolean;
}

function formatFullMonth(dateStr: string) {
  const d = new Date(dateStr + 'T00:00:00');
  return `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

function formatHourLabel(hour24: number) {
  const period = hour24 >= 12 ? 'PM' : 'AM';
  const h = hour24 % 12 || 12;
  return `${h}:00 ${period}`;
}

function parseScheduleHour(timeStr: string): number {
  const m = timeStr.match(/(\d+):(\d+)\s*(AM|PM)/i);
  if (!m) return 8;
  let h = parseInt(m[1], 10);
  const period = m[3].toUpperCase();
  if (period === 'PM' && h !== 12) h += 12;
  if (period === 'AM' && h === 12) h = 0;
  return h;
}

export default function PlannerPage() {
  const { state, dispatch } = useAppContext();
  const [selectedDate, setSelectedDate] = useState(getToday());
  const [calView, setCalView] = useState<'day' | 'week' | 'month'>('day');

  // Top 3 priority input
  const [showAddPriority, setShowAddPriority] = useState(false);
  const [newPriority, setNewPriority] = useState('');

  // Other tasks (persisted per date in localStorage alongside plannerDays)
  const [otherTasksJson, setOtherTasksJson] = useLocalDraft(`v3-planner-other-${selectedDate}`, '[]');
  const otherTasks = useMemo<ExtraTask[]>(() => {
    try {
      const parsed: unknown = JSON.parse(otherTasksJson);
      return Array.isArray(parsed) ? parsed.filter((item): item is ExtraTask => Boolean(item && typeof item.id === 'string' && typeof item.text === 'string' && typeof item.completed === 'boolean')) : [];
    } catch { return []; }
  }, [otherTasksJson]);
  const [showAddOther, setShowAddOther] = useState(false);
  const [newOtherTask, setNewOtherTask] = useState('');

  // Notepad (synced to Postgres via plannerDays[selectedDate].notes; migrates any local draft)
  const [legacyNote, setLegacyNote] = useLocalDraft(`v3-planner-note-${selectedDate}`);
  const [notepadExpanded, setNotepadExpanded] = useState(false);

  // Schedule block input
  const [showAddSchedule, setShowAddSchedule] = useState(false);
  const [newScheduleTime, setNewScheduleTime] = useState('09:00');
  const [newScheduleTitle, setNewScheduleTitle] = useState('');

  const weekDates = getWeekDates(selectedDate);
  const today = getToday();
  const plannerDay = state.plannerDays[selectedDate] || {
    date: selectedDate,
    dailyFocus: '',
    notes: '',
    priorities: [],
    schedule: [],
  };
  const notepad = plannerDay.notes || '';

  // One-time migration: if user had a localStorage note on this device and DB note is empty, push it to DB
  useEffect(() => {
    if (!plannerDay.notes && legacyNote && legacyNote.trim()) {
      dispatch({ type: 'SET_PLANNER_NOTES', payload: { date: selectedDate, notes: legacyNote } });
      setLegacyNote('');
    }
  }, [dispatch, legacyNote, plannerDay.notes, selectedDate, setLegacyNote]);

  const saveOtherTasks = (next: ExtraTask[]) => setOtherTasksJson(JSON.stringify(next));
  const handleNoteChange = (value: string) => {
    dispatch({ type: 'SET_PLANNER_NOTES', payload: { date: selectedDate, notes: value } });
  };

  const navigateWeek = (direction: number) => {
    const d = new Date(selectedDate + 'T00:00:00');
    d.setDate(d.getDate() + 7 * direction);
    setSelectedDate(d.toISOString().split('T')[0]);
  };

  const handleAddPriority = () => {
    if (!newPriority.trim() || plannerDay.priorities.length >= 3) return;
    dispatch({ type: 'ADD_PRIORITY', payload: { date: selectedDate, text: newPriority.trim() } });
    setNewPriority('');
    setShowAddPriority(false);
  };

  const handleAddOther = () => {
    if (!newOtherTask.trim()) return;
    saveOtherTasks([...otherTasks, { id: `ot-${Date.now()}`, text: newOtherTask.trim(), completed: false }]);
    setNewOtherTask('');
    setShowAddOther(false);
  };

  const handleAddScheduleItem = () => {
    if (!newScheduleTitle.trim()) return;
    const [hours, minutes] = newScheduleTime.split(':').map(Number);
    const period = hours >= 12 ? 'PM' : 'AM';
    const h = hours % 12 || 12;
    const formattedTime = `${h}:${minutes.toString().padStart(2, '0')} ${period}`;
    dispatch({
      type: 'ADD_SCHEDULE_ITEM',
      payload: { date: selectedDate, time: formattedTime, title: newScheduleTitle.trim() },
    });
    setNewScheduleTitle('');
    setNewScheduleTime('09:00');
    setShowAddSchedule(false);
  };

  const countItems = (date: string) => {
    const day = state.plannerDays[date];
    if (!day) return 0;
    return day.priorities.length + day.schedule.length;
  };

  const selectedDateObj = new Date(selectedDate + 'T00:00:00');
  const monthStart = new Date(selectedDateObj.getFullYear(), selectedDateObj.getMonth(), 1);
  const monthCells = Array.from({ length: 35 }, (_, i) => {
    const d = new Date(monthStart);
    d.setDate(1 - monthStart.getDay() + i);
    return d.toISOString().split('T')[0];
  });

  return (
    <div className="v3-page-shell">
      {/* Header */}
      <header className="v3-page-header">
        <div className="v3-page-title-group">
          <h1>Daily Planner</h1>
          <p>Focus on what moves the needle today.</p>
        </div>
        <div className="v3-page-header-right">
          {selectedDate !== today && (
            <button type="button" className="v3-pill-btn" onClick={() => setSelectedDate(today)}>
              Today
            </button>
          )}
          <V3TopUtility />
        </div>
      </header>

      {/* Top Horizontal Date Strip Card */}
      <section className="v3-planner-strip-card" aria-label="Week navigation">
        <div className="v3-planner-month-nav">
          <button type="button" className="v3-icon-btn-sm" aria-label="Previous week" onClick={() => navigateWeek(-1)}>
            ‹
          </button>
          <span className="v3-planner-month-label">{formatFullMonth(selectedDate)}</span>
          <button type="button" className="v3-icon-btn-sm" aria-label="Next week" onClick={() => navigateWeek(1)}>
            ›
          </button>
        </div>

        <div className="v3-planner-days-row">
          {weekDates.map((date) => {
            const d = new Date(date + 'T00:00:00');
            const isSelected = date === selectedDate;
            const hasItems = countItems(date) > 0;
            return (
              <button
                key={date}
                type="button"
                onClick={() => setSelectedDate(date)}
                className={`v3-planner-day-tile${isSelected ? ' is-selected' : ''}${hasItems ? ' has-items' : ''}`}
                aria-pressed={isSelected}
              >
                <span className="day-abbr">{DAYS_SHORT[d.getDay()]}</span>
                <span className="day-num">{d.getDate()}</span>
                <span className="day-dot" aria-hidden="true" />
              </button>
            );
          })}
        </div>
      </section>

      {/* Split Notebook Card */}
      <section className="v3-notebook-card">
        {/* Left Warm Paper Page */}
        <div className="v3-notebook-left">
          {/* TOP 3 */}
          <div>
            <div className="v3-notebook-section-head">
              <span className="v3-mono-label">TOP 3</span>
              <span className="v3-mono-label">
                {plannerDay.priorities.filter((p) => p.completed).length}/{plannerDay.priorities.length}
              </span>
            </div>

            {plannerDay.priorities.map((p, idx) => (
              <div key={p.id} className={`v3-task-row${p.completed ? ' is-done' : ''}`}>
                <button
                  type="button"
                  className={`v3-task-check${p.completed ? ' is-done' : ''}`}
                  onClick={() => dispatch({ type: 'TOGGLE_PRIORITY', payload: { date: selectedDate, id: p.id } })}
                  aria-label={p.completed ? 'Mark incomplete' : 'Mark complete'}
                >
                  {p.completed ? '✓' : ''}
                </button>
                <span className="v3-mono-label" style={{ minWidth: 16 }}>
                  {idx + 1}.
                </span>
                <span className="v3-task-text">{p.text}</span>
                <button
                  type="button"
                  className="v3-task-del"
                  aria-label="Remove priority"
                  onClick={() => dispatch({ type: 'REMOVE_PRIORITY', payload: { date: selectedDate, id: p.id } })}
                >
                  ✕
                </button>
              </div>
            ))}

            {plannerDay.priorities.length < 3 && (
              showAddPriority ? (
                <div className="v3-task-row" style={{ gap: 8 }}>
                  <input
                    className="v3-field-input"
                    type="text"
                    placeholder="Add a Top 3 priority..."
                    value={newPriority}
                    onChange={(e) => setNewPriority(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleAddPriority();
                      if (e.key === 'Escape') setShowAddPriority(false);
                    }}
                    autoFocus
                  />
                  <button type="button" className="v3-pill-btn v3-pill-btn-navy" onClick={handleAddPriority}>
                    Add
                  </button>
                </div>
              ) : (
                <button type="button" className="v3-inline-add-btn" onClick={() => setShowAddPriority(true)}>
                  + Add priority
                </button>
              )
            )}
          </div>

          {/* OTHER TASKS */}
          <div>
            <div className="v3-notebook-section-head">
              <span className="v3-mono-label">OTHER TASKS</span>
              <span className="v3-mono-label">{otherTasks.length}</span>
            </div>

            {otherTasks.map((t) => (
              <div key={t.id} className={`v3-task-row${t.completed ? ' is-done' : ''}`}>
                <button
                  type="button"
                  className={`v3-task-check${t.completed ? ' is-done' : ''}`}
                  onClick={() =>
                    saveOtherTasks(otherTasks.map((x) => (x.id === t.id ? { ...x, completed: !x.completed } : x)))
                  }
                  aria-label={t.completed ? 'Mark incomplete' : 'Mark complete'}
                >
                  {t.completed ? '✓' : ''}
                </button>
                <span className="v3-task-text">{t.text}</span>
                <button
                  type="button"
                  className="v3-task-del"
                  aria-label="Remove task"
                  onClick={() => saveOtherTasks(otherTasks.filter((x) => x.id !== t.id))}
                >
                  ✕
                </button>
              </div>
            ))}

            {showAddOther ? (
              <div className="v3-task-row" style={{ gap: 8 }}>
                <input
                  className="v3-field-input"
                  type="text"
                  placeholder="Add a task..."
                  value={newOtherTask}
                  onChange={(e) => setNewOtherTask(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleAddOther();
                    if (e.key === 'Escape') setShowAddOther(false);
                  }}
                  autoFocus
                />
                <button type="button" className="v3-pill-btn v3-pill-btn-navy" onClick={handleAddOther}>
                  Add
                </button>
              </div>
            ) : (
              <button type="button" className="v3-inline-add-btn" onClick={() => setShowAddOther(true)}>
                + Add a task
              </button>
            )}
          </div>

          {/* NOTEPAD */}
          <div>
            <div className="v3-notebook-section-head">
              <span className="v3-mono-label">NOTEPAD</span>
              <button
                type="button"
                className="v3-icon-btn-sm"
                title={notepadExpanded ? 'Collapse notepad' : 'Expand notepad'}
                aria-label="Expand notepad"
                onClick={() => setNotepadExpanded((prev) => !prev)}
              >
                ⤢
              </button>
            </div>
            <textarea
              className="v3-notepad-area"
              rows={notepadExpanded ? 10 : 5}
              placeholder="Brain dump, meeting notes, reflections..."
              value={notepad}
              onChange={(e) => handleNoteChange(e.target.value)}
            />
          </div>

          {/* DAILY WIN (persisted via plannerDay.dailyFocus) */}
          <div>
            <div className="v3-notebook-section-head">
              <span className="v3-mono-label">DAILY WIN</span>
            </div>
            <input
              className="v3-daily-win-input"
              type="text"
              placeholder="What is the one thing that will make today a win?"
              value={plannerDay.dailyFocus}
              onChange={(e) =>
                dispatch({ type: 'SET_DAILY_FOCUS', payload: { date: selectedDate, focus: e.target.value } })
              }
            />
          </div>
        </div>

        {/* Right White Calendar Page */}
        <div className="v3-notebook-right">
          <div className="v3-notebook-section-head" style={{ flexWrap: 'wrap', gap: 10 }}>
            <span className="v3-mono-label">CALENDAR</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div className="v3-segmented" role="tablist" aria-label="Calendar view">
                {(['day', 'week', 'month'] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    role="tab"
                    aria-selected={calView === v}
                    className={calView === v ? 'is-active' : ''}
                    onClick={() => setCalView(v)}
                    style={{ textTransform: 'capitalize' }}
                  >
                    {v}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="v3-pill-btn v3-pill-btn-navy"
                onClick={() => setShowAddSchedule((prev) => !prev)}
              >
                + Block
              </button>
            </div>
          </div>

          {showAddSchedule && (
            <div className="v3-task-row" style={{ gap: 8, flexWrap: 'wrap' }}>
              <input
                type="time"
                className="v3-field-input"
                style={{ width: 130 }}
                value={newScheduleTime}
                onChange={(e) => setNewScheduleTime(e.target.value)}
              />
              <input
                type="text"
                className="v3-field-input"
                style={{ flex: 1, minWidth: 160 }}
                placeholder="Deep work, workout, call..."
                value={newScheduleTitle}
                onChange={(e) => setNewScheduleTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAddScheduleItem();
                  if (e.key === 'Escape') setShowAddSchedule(false);
                }}
                autoFocus
              />
              <button type="button" className="v3-pill-btn v3-pill-btn-navy" onClick={handleAddScheduleItem}>
                Add
              </button>
            </div>
          )}

          {calView === 'day' && (
            <div className="v3-timeline-list">
              {HOURS.map((hour) => {
                const itemsInHour = plannerDay.schedule.filter((item) => parseScheduleHour(item.time) === hour);
                return (
                  <div key={hour} className="v3-timeline-slot">
                    <span className="v3-timeline-hour">{formatHourLabel(hour)}</span>
                    <div>
                      {itemsInHour.map((item) => (
                        <div
                          key={item.id}
                          className={`v3-timeline-block${item.completed ? ' is-done' : ''}`}
                          onClick={() =>
                            dispatch({ type: 'TOGGLE_SCHEDULE_ITEM', payload: { date: selectedDate, id: item.id } })
                          }
                        >
                          <span>
                            <strong>{item.time}</strong> · {item.title}
                          </span>
                          <button
                            type="button"
                            className="v3-task-del"
                            aria-label="Remove block"
                            onClick={(e) => {
                              e.stopPropagation();
                              dispatch({ type: 'REMOVE_SCHEDULE_ITEM', payload: { date: selectedDate, id: item.id } });
                            }}
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {calView === 'week' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {weekDates.map((dStr) => {
                const d = new Date(dStr + 'T00:00:00');
                const dayData = state.plannerDays[dStr];
                const items = dayData?.schedule || [];
                return (
                  <div
                    key={dStr}
                    className="v3-task-row"
                    style={{
                      flexDirection: 'column',
                      alignItems: 'stretch',
                      cursor: 'pointer',
                      borderColor: dStr === selectedDate ? '#4A9BE0' : undefined,
                    }}
                    onClick={() => {
                      setSelectedDate(dStr);
                      setCalView('day');
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong>
                        {DAYS_SHORT[d.getDay()]}, {MONTHS[d.getMonth()]} {d.getDate()}
                      </strong>
                      <span className="v3-mono-label">{items.length} blocks</span>
                    </div>
                    {items.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                        {items.map((it) => (
                          <span key={it.id} className="v3-metric-pill">
                            {it.time} {it.title}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {calView === 'month' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 6 }}>
              {DAYS_SHORT.map((d) => (
                <div key={d} className="v3-mono-label" style={{ textAlign: 'center', padding: '4px 0' }}>
                  {d}
                </div>
              ))}
              {monthCells.map((dateStr) => {
                const d = new Date(dateStr + 'T00:00:00');
                const count = countItems(dateStr);
                const isSel = dateStr === selectedDate;
                return (
                  <button
                    key={dateStr}
                    type="button"
                    onClick={() => {
                      setSelectedDate(dateStr);
                      setCalView('day');
                    }}
                    className={`v3-planner-day-tile${isSel ? ' is-selected' : ''}${count > 0 ? ' has-items' : ''}`}
                    style={{
                      border: '1px solid var(--color-border)',
                      opacity: d.getMonth() === selectedDateObj.getMonth() ? 1 : 0.45,
                    }}
                  >
                    <span className="day-num" style={{ fontSize: '0.86rem' }}>
                      {d.getDate()}
                    </span>
                    <span className="day-dot" />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
