'use client';
import { useState } from 'react';
import { useAppContext } from '@/context/AppContext';
import { monthDays, weekDays, scheduleHour } from '@/lib/calendarDates';
import V4Dialog from './V4Dialog';

export default function PlannerCalendar({ view, date, onAdd }: { view: 'week' | 'month'; date: string; onAdd: (date: string) => void }) {
  const { state, dispatch } = useAppContext();
  const [drawer, setDrawer] = useState<string | null>(null);
  const [detail, setDetail] = useState<{ date: string; id: string } | null>(null);
  const dates = view === 'week' ? weekDays(date) : monthDays(date, true);
  const day = drawer ? state.plannerDays[drawer] : null;
  const event = detail ? state.plannerDays[detail.date]?.schedule.find(item => item.id === detail.id) : null;
  const label = (value: string) => new Date(value+'T12:00:00').toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'});
  return <section className="v4-calendar" aria-label={`${view} calendar`}>
    <div className={`v4-calendar-grid ${view}`}>
      {view === 'week' ? <>
        <div className="v4-week-header"><span />{dates.map(value => <button key={value} onClick={() => setDrawer(value)}>{label(value)}</button>)}</div>
        <div className="v4-week-hours">{Array.from({length:24},(_,hour) => <div className="v4-week-hour" key={hour}>
          <time>{String(hour).padStart(2,'0')}:00</time>{dates.map(value => <div className="v4-hour-cell" key={value}>
            {(state.plannerDays[value]?.schedule || []).filter(item => scheduleHour(item.time) === hour).map(item => <button className={`v4-calendar-event${item.completed?' is-done':''}`} key={item.id} onClick={() => setDetail({date:value,id:item.id})}>{item.time} · {item.title}</button>)}
          </div>)}
        </div>)}</div>
      </> : <>
        {['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(name => <span className="v4-month-heading" key={name}>{name}</span>)}
        {dates.map(value => <div key={value} className={`v4-month-cell${value.slice(0,7)!==date.slice(0,7)?' is-adjacent':''}${value===date?' is-selected':''}`}>
          <button className="v4-date-button" onClick={() => setDrawer(value)} aria-label={`Open ${label(value)}`}>{Number(value.slice(-2))}</button>
          {(state.plannerDays[value]?.schedule||[]).map(item => <button className="v4-calendar-event" key={item.id} onClick={() => setDetail({date:value,id:item.id})}>{item.time} {item.title}</button>)}
          {(state.plannerDays[value]?.priorities||[]).map(item => <button className="v4-calendar-task" key={item.id} onClick={() => setDrawer(value)}>{item.completed?'✓ ':'○ '}{item.text}</button>)}
        </div>)}
      </>}
    </div>
    {drawer && <aside className="v4-day-drawer" aria-label="Day details" onKeyDown={e => {if(e.key==='Escape')setDrawer(null);}}>
      <header><h2>{label(drawer)}</h2><button onClick={() => setDrawer(null)} className="v3-icon-btn-sm" aria-label="Close day details">×</button></header>
      <h3>Tasks</h3>{day?.priorities.length ? day.priorities.map(item => <label key={item.id} className="v4-drawer-task"><input type="checkbox" checked={item.completed} onChange={() => dispatch({type:'TOGGLE_PRIORITY',payload:{date:drawer,id:item.id}})} />{item.text}</label>) : <p>No tasks for this day.</p>}
      <h3>Schedule</h3>{day?.schedule.length ? day.schedule.map(item => <button className="v4-calendar-event" key={item.id} onClick={() => setDetail({date:drawer,id:item.id})}>{item.time} · {item.title}</button>) : <p>No events for this day.</p>}
      {day?.notes && <><h3>Notes</h3><p className="v4-note-text">{day.notes}</p></>}
      <button className="v3-pill-btn" onClick={() => onAdd(drawer)}>+ Add to planner</button>
    </aside>}
    {event && detail && <V4Dialog title="Event details" onClose={() => setDetail(null)}>
      <h3>{event.title}</h3><p>{label(detail.date)} · {event.time}</p>
      <label className="v4-drawer-task"><input type="checkbox" checked={event.completed} onChange={() => dispatch({type:'TOGGLE_SCHEDULE_ITEM',payload:{date:detail.date,id:event.id}})} />Completed</label>
      <footer><button className="v3-pill-btn" onClick={() => { if(window.confirm('Delete this event?')) {dispatch({type:'REMOVE_SCHEDULE_ITEM',payload:{date:detail.date,id:event.id}});setDetail(null);} }}>Delete event</button><button className="v3-pill-btn" onClick={() => setDetail(null)}>Done</button></footer>
    </V4Dialog>}
  </section>;
}
