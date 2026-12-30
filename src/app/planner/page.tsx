'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLocalDraft } from '@/lib/useLocalDraft';
import { useAppContext } from '@/context/AppContext';
import { getToday, getWeekDates } from '@/lib/storage';
import V4Dialog from '@/components/V4Dialog';
import PlannerCalendar from '@/components/PlannerCalendar';
import { dateKey, scheduleHour } from '@/lib/calendarDates';
import V3TopUtility from '@/components/V3TopUtility';

const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const HOURS = Array.from({ length: 24 }, (_, i) => i);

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


export default function PlannerPage() {
  const { state, dispatch } = useAppContext();
  const router = useRouter();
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
  const [entryKind, setEntryKind] = useState<'task'|'event'|'note'>('event');
  const [entryDate, setEntryDate] = useState(getToday());
  const openEntry = (date: string) => { setEntryDate(date); setShowAddSchedule(true); };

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
  const hasDayContent = plannerDay.priorities.length > 0 || plannerDay.schedule.length > 0 || otherTasks.length > 0 || Boolean(notepad.trim()) || Boolean(plannerDay.dailyFocus.trim());
  const showBlankDay = !hasDayContent && !showAddOther && !showAddPriority && !showAddSchedule;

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
    if (calView === 'month') { d.setDate(1); d.setMonth(d.getMonth() + direction); } else d.setDate(d.getDate() + 7 * direction);
    setSelectedDate(dateKey(d));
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
    if (!newScheduleTitle.trim() || !entryDate || (entryKind === 'event' && !newScheduleTime)) return;
    if (entryKind === 'task') dispatch({type:'ADD_PRIORITY',payload:{date:entryDate,text:newScheduleTitle.trim()}});
    else if (entryKind === 'note') dispatch({type:'SET_PLANNER_NOTES',payload:{date:entryDate,notes:[state.plannerDays[entryDate]?.notes,newScheduleTitle.trim()].filter(Boolean).join('\n')}});
    else {
    const [hours, minutes] = newScheduleTime.split(':').map(Number);
    const period = hours >= 12 ? 'PM' : 'AM';
    const h = hours % 12 || 12;
    const formattedTime = `${h}:${minutes.toString().padStart(2, '0')} ${period}`;
    dispatch({
      type: 'ADD_SCHEDULE_ITEM',
      payload: { date: entryDate, time: formattedTime, title: newScheduleTitle.trim() },
    });
    }
    setNewScheduleTitle('');
    setNewScheduleTime('09:00');
    setShowAddSchedule(false);
  };

  const countItems = (date: string) => {
    const day = state.plannerDays[date];
    if (!day) return 0;
    return day.priorities.length + day.schedule.length;
  };


  return (
    <div className="v3-page-shell">
      {/* Header */}
      <header className="v3-page-header">
        <div className="v3-page-title-group">
          <h1>Planner</h1>
          <p>Today · Plan your day. Own your outcomes.</p>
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
          <button type="button" className="v3-icon-btn-sm" aria-label={calView === 'month' ? 'Previous month' : 'Previous week'} onClick={() => navigateWeek(-1)}>
            ‹
          </button>
          <span className="v3-planner-month-label">{formatFullMonth(selectedDate)}</span>
          <button type="button" className="v3-icon-btn-sm" aria-label={calView === 'month' ? 'Next month' : 'Next week'} onClick={() => navigateWeek(1)}>
            ›
          </button>
        </div>

        {calView === 'day' && <div className="v3-planner-days-row">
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
        </div>}
        <div className="v3-segmented" aria-label="Calendar view">{(['day','week','month'] as const).map(view => <button key={view} aria-pressed={calView===view} className={calView===view?'is-active':''} onClick={() => setCalView(view)}>{view[0].toUpperCase()+view.slice(1)}</button>)}</div>
        <button className="v3-pill-btn" onClick={() => openEntry(selectedDate)}>+ Add</button>
      </section>

      {/* Blank-day state stays focused until the user chooses how to begin. */}
      {calView !== 'day' ? <PlannerCalendar view={calView} date={selectedDate} onAdd={openEntry} /> : showBlankDay ? (
        <section className="v3-planner-empty-card" aria-label="Empty planner day">
          <div className="v3-planner-empty-icon" aria-hidden="true">✦</div>
          <h2>Your day is clear</h2>
          <p>Start with a simple plan and make today count.</p>
          <div className="v3-planner-empty-actions">
            <button type="button" className="v3-pill-btn v3-pill-btn-navy" onClick={() => router.push('/coach')}>Plan my day</button>
            <button type="button" className="v3-pill-btn" onClick={() => setShowAddOther(true)}>Add a task</button>
          </div>
        </section>
      ) : <section className="v3-notebook-card">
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
              rows={5}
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
                onClick={() => openEntry(selectedDate)}
              >
                + Block
              </button>
            </div>
          </div>

          {calView === 'day' && (
            <div className="v3-timeline-list">
              {HOURS.map((hour) => {
                const itemsInHour = plannerDay.schedule.filter((item) => scheduleHour(item.time) === hour);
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


        </div>
      </section>}
      {notepadExpanded && <V4Dialog title="Notepad" wide onClose={() => setNotepadExpanded(false)}><p>{selectedDate} · Changes save automatically</p><textarea aria-label="Expanded notepad" className="v3-notepad-area v4-expanded-note" maxLength={20000} value={notepad} onChange={e=>handleNoteChange(e.target.value)} /><footer><button className="v3-pill-btn" onClick={()=>setNotepadExpanded(false)}>Done</button></footer></V4Dialog>}
      {showAddSchedule && <V4Dialog title="Add to planner" onClose={()=>setShowAddSchedule(false)}><form onSubmit={e=>{e.preventDefault();handleAddScheduleItem();}}>
        <div className="v3-segmented">{(['task','event','note'] as const).map(kind=><button key={kind} type="button" aria-pressed={entryKind===kind} className={entryKind===kind?'is-active':''} onClick={()=>setEntryKind(kind)}>{kind[0].toUpperCase()+kind.slice(1)}</button>)}</div>
        <label className="v4-field">Title<input autoFocus required maxLength={1000} className="v3-field-input" value={newScheduleTitle} onChange={e=>setNewScheduleTitle(e.target.value)} /></label>
        <div className="v3-form-grid-2"><label className="v4-field">Date<input className="v3-field-input" type="date" required value={entryDate} onChange={e=>setEntryDate(e.target.value)} /></label>{entryKind==='event'&&<label className="v4-field">Time<input className="v3-field-input" type="time" required value={newScheduleTime} onChange={e=>setNewScheduleTime(e.target.value)} /></label>}</div>
        <footer><button type="button" className="v3-pill-btn" onClick={()=>setShowAddSchedule(false)}>Cancel</button><button className="v3-pill-btn v3-pill-btn-navy" disabled={!newScheduleTitle.trim()}>Add {entryKind}</button></footer>
      </form></V4Dialog>}
    </div>
  );
}
