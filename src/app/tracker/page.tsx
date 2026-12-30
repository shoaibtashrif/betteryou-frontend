'use client';
import {useState} from 'react';
import Link from 'next/link';
import {useAppContext} from '@/context/AppContext';
import {getToday} from '@/lib/storage';
import {addDays, dateKey, weekDays, monthDays} from '@/lib/calendarDates';
import type {DayStatus} from '@/lib/types';
import V4Dialog from '@/components/V4Dialog';
import V3TopUtility from '@/components/V3TopUtility';

const ICONS = {target:'◎',book:'▤',fitness:'◇',sun:'☀',moon:'☾',heart:'♡'};
const COLORS = ['#2fb36b','#2A9DBF','#F05A3C','#8B5CF6','#F59E0B'];
export default function TrackerPage() {
  const {state,dispatch}=useAppContext();
  const [date,setDate]=useState(getToday());
  const [view,setView]=useState<'week'|'month'>('week');
  const [review,setReview]=useState(false);
  const [adding,setAdding]=useState(false);
  const [name,setName]=useState('');
  const [icon,setIcon]=useState<keyof typeof ICONS>('target');
  const [color,setColor]=useState(COLORS[0]);
  const [time,setTime]=useState('');
  const [checkIn,setCheckIn]=useState(false);
  const dates=view==='week'?weekDays(date):monthDays(date);
  const reviewDates=weekDays(date);
  const status=(id:string,day:string):DayStatus=>state.goalEntries.find(entry=>entry.goalId===id&&entry.date===day)?.status||'none';
  const cycle=(id:string,day:string)=>{const next:Record<DayStatus,DayStatus>={none:'yes',yes:'no',no:'skip',skip:'none'};dispatch({type:'SET_GOAL_STATUS',payload:{goalId:id,date:day,status:next[status(id,day)]}});};
  const shift=(delta:number)=>{if(view==='week')setDate(addDays(date,7*delta));else{const d=new Date(date+'T12:00:00');d.setDate(1);d.setMonth(d.getMonth()+delta);setDate(dateKey(d));}};
  const done=state.goalEntries.filter(entry=>reviewDates.includes(entry.date)&&entry.status==='yes');
  const missed=state.goalEntries.filter(entry=>reviewDates.includes(entry.date)&&entry.status==='no');
  const recorded=state.goalEntries.filter(entry=>reviewDates.includes(entry.date)&&entry.status!=='none');
  const nextWeek=weekDays(addDays(date,7));
  const nextPriorities=nextWeek.flatMap(day=>(state.plannerDays[day]?.priorities||[]).map(item=>({...item,date:day}))).slice(0,3);
  const create=()=>{if(!name.trim())return;dispatch({type:'ADD_GOAL',payload:{name:name.trim(),color,icon,preferredTime:time,coachCheckIn:checkIn}});setAdding(false);setName('');setTime('');setCheckIn(false);};
  const short=(value:string)=>new Date(value+'T12:00:00').toLocaleDateString(undefined,{month:'short',day:'numeric'});
  return <div className="v3-page-shell v4-tracker">
    <header className="v3-page-header"><div className="v3-page-title-group"><h1>{review?'Weekly review':'Habit Tracker'}</h1><p>{review?short(reviewDates[0])+' – '+short(reviewDates[6]):'Build the habits. Become the standard.'}</p></div><div className="v3-page-header-right">{review?<button className="v3-pill-btn" onClick={()=>setReview(false)}>← Back to habits</button>:<><button className="v3-pill-btn" onClick={()=>setReview(true)}>Weekly review ↗</button><button className="v3-pill-btn v3-pill-btn-navy" onClick={()=>setAdding(true)}>New habit +</button></>}<V3TopUtility /></div></header>
    {review?<><section className="v4-review-summary"><h2>{recorded.length?'Your week, in perspective':'Your week is ready to begin'}</h2><p>{done.length} completed · {missed.length} missed · {recorded.length} recorded check-ins</p></section><div className="v4-review-grid">
      <section><h2>Wins</h2>{done.length?state.goals.filter(goal=>done.some(entry=>entry.goalId===goal.id)).map(goal=><div className="v4-review-item" key={goal.id}><strong>{goal.name}</strong><p>{done.filter(entry=>entry.goalId===goal.id).length} completed check-ins this week</p></div>):<p>No completed check-ins recorded for this week yet.</p>}</section>
      <section><h2>Patterns to fix</h2>{missed.length?state.goals.filter(goal=>missed.some(entry=>entry.goalId===goal.id)).map(goal=><div className="v4-review-item" key={goal.id}><strong>{goal.name}</strong><p>Missed on {missed.filter(entry=>entry.goalId===goal.id).map(entry=>short(entry.date)).join(', ')}</p></div>):<p>No missed check-ins recorded for this week.</p>}</section>
      <section><h2>Next week’s Big 3</h2>{nextPriorities.length?nextPriorities.map(item=><div className="v4-review-item" key={item.id}><strong>{item.text}</strong><p>{short(item.date)}</p></div>):<p>No priorities saved for next week yet.</p>}<Link className="v3-pill-btn" href="/planner">Open planner →</Link></section>
    </div></>:<section className="v4-habits-panel"><header><div><h2>Habits</h2><p>{state.goals.length} habits · {short(dates[0])} – {short(dates[dates.length-1])}</p></div><div className="v4-row"><div className="v3-segmented">{(['week','month'] as const).map(value=><button key={value} className={view===value?'is-active':''} aria-pressed={view===value} onClick={()=>setView(value)}>{value==='week'?'Week':'Month'}</button>)}</div><button className="v3-icon-btn-sm" aria-label="Previous range" onClick={()=>shift(-1)}>‹</button><button className="v3-icon-btn-sm" aria-label="Next range" onClick={()=>shift(1)}>›</button></div></header>
      {!state.goals.length&&<div className="v4-empty"><h2>A small habit. A better day.</h2><p>Create your first habit to start tracking real progress.</p></div>}
      {state.goals.map(goal=><article className="v4-habit" key={goal.id}><header><span className="v4-habit-icon" style={{color:goal.color}}>{ICONS[goal.icon as keyof typeof ICONS]||'◎'}</span><div><strong>{goal.name}</strong><p>{goal.preferredTime||'Any time'}{goal.coachCheckIn?' · Coach check-in preference on':''}</p></div><button className="v3-icon-btn-sm" aria-label={'Delete '+goal.name} onClick={()=>{if(window.confirm('Delete this habit and its check-in history?'))dispatch({type:'REMOVE_GOAL',payload:goal.id});}}>×</button></header>
        <div className={'v4-habit-days '+view}>{dates.map(day=><div key={day}><span>{new Date(day+'T12:00:00').toLocaleDateString(undefined,{weekday:'short'})} {Number(day.slice(-2))}</span><button className={'v4-check '+status(goal.id,day)} aria-label={goal.name+', '+day+': '+status(goal.id,day)+'. Click to change status.'} title={day+': '+status(goal.id,day)} onClick={()=>cycle(goal.id,day)}>{({yes:'✓',no:'×',skip:'–',none:'○'})[status(goal.id,day)]}</button></div>)}</div>
      </article>)}
      <button className="v3-inline-add-btn" onClick={()=>setAdding(true)}>+ Add habit</button><p className="v4-muted">✓ Done · × Missed · – Skipped · ○ Not recorded</p>
    </section>}
    {adding&&<V4Dialog title="New habit" onClose={()=>setAdding(false)}><form onSubmit={e=>{e.preventDefault();create();}}>
      <label className="v4-field">Habit name<input autoFocus className="v3-field-input" required maxLength={500} placeholder="e.g. Read 20 pages" value={name} onChange={e=>setName(e.target.value)} /></label>
      <fieldset className="v4-picker"><legend>Choose an icon</legend>{Object.entries(ICONS).map(([key,label])=><button key={key} type="button" aria-label={key} aria-pressed={icon===key} onClick={()=>setIcon(key as keyof typeof ICONS)}>{label}</button>)}</fieldset>
      <fieldset className="v4-picker"><legend>Habit color</legend>{COLORS.map(value=><button key={value} type="button" style={{color:value}} aria-label={value} aria-pressed={color===value} onClick={()=>setColor(value)}>●</button>)}</fieldset>
      <label className="v4-field">Preferred time (optional)<input className="v3-field-input" type="time" value={time} onChange={e=>setTime(e.target.value)} /></label>
      <label className="v4-switch-row"><span>Coach check-in<small>Save your preference. Schedule calls separately in Calls.</small></span><input type="checkbox" role="switch" checked={checkIn} onChange={e=>setCheckIn(e.target.checked)} /></label>
      <footer><button type="button" className="v3-pill-btn" onClick={()=>setAdding(false)}>Cancel</button><button className="v3-pill-btn v3-pill-btn-navy" disabled={!name.trim()}>Create habit</button></footer>
    </form></V4Dialog>}
  </div>;
}
