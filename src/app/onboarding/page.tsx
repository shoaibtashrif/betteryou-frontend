'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAppContext } from '@/context/AppContext';
import { fetchOnboardingQuestions } from '@/lib/apiClient';
import { featureRequest } from '@/lib/userFeatures';
import { zonedSchedule } from '@/lib/zonedSchedule';
import type { OnboardingQuestion } from '@/lib/types';
import { BetterYouMark } from '@/components/V3AuthVisual';

const ASSET = '/images/figma/v4-onboarding/';
const ICONS: Record<string, string[]> = {
  work:['dd6b2f6545c26364.svg'], health:['1e498a19f4df34d3.svg'], family:['43ee8b59614b0ba8.svg'],
  learning:['b874c18042fdb219.svg'], sleep:['126789a9a4fa7402.svg'], mind:['08f4d615143c7898.svg','987d0d52b1519967.svg'],
  early:['6ca222dd1deed4c8.svg','d670feaeed69a8fc.svg'], morning:['08f4d615143c7898.svg','987d0d52b1519967.svg'],
  afternoon:['839b71f2316f4a40.svg','6803015e3b7314cc.svg'], evening:['e29296afc21967a1.svg'],
  easy:['4c870c30597fa86a.svg'], sometimes:['e5db6610309181d2.svg'], hard:['43ee8b59614b0ba8.svg'],
  voice:['96cb22e3f97aa33f.svg'], message:['582d7c4c29c93486.svg'], both:['4c870c30597fa86a.svg'],
};
function OptionIcon({id}:{id:string}) {
  return <span className={`v4-onboard-icon icon-${id}`} aria-hidden="true">{(ICONS[id]||[]).map(file=><img key={file} src={ASSET+file} alt="" />)}</span>;
}
function CoachEmblem(){return <span className="v4-onboard-emblem" aria-hidden="true">{['3ef1c902d545ccb4.svg','fc30ede904988e2a.svg','090a114287a0c7e5.svg'].map(file=><img key={file} src={ASSET+file} alt="" />)}</span>;}
function tomorrowInZone(timeZone:string) {
  const parts=Object.fromEntries(new Intl.DateTimeFormat('en',{timeZone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(p=>[p.type,p.value]));
  const date=new Date(`${parts.year}-${parts.month}-${parts.day}T12:00:00Z`);date.setUTCDate(date.getUTCDate()+1);return date.toISOString().slice(0,10);
}
export default function OnboardingPage() {
  const router=useRouter();
  const {authUser,state,completeOnboarding,logout}=useAppContext();
  const [started,setStarted]=useState(false),[index,setIndex]=useState(0);
  const [questions,setQuestions]=useState<OnboardingQuestion[]>([]);
  const [answers,setAnswers]=useState<Record<string,string>>({version:'v4'});
  const [error,setError]=useState(''),[loading,setLoading]=useState(true),[submitting,setSubmitting]=useState(false);
  const [customGoal,setCustomGoal]=useState(''),[time,setTime]=useState('07:00'),[date,setDate]=useState('');
  const [editingTime,setEditingTime]=useState(false),[callSaved,setCallSaved]=useState(false);
  const heading=useRef<HTMLHeadingElement>(null);
  const timeZone=state.profile.timezone||Intl.DateTimeFormat().resolvedOptions().timeZone;
  useEffect(()=>{setDate(tomorrowInZone(timeZone));},[timeZone]);
  useEffect(()=>{
    if(!authUser)return;
    let current=true;
    Promise.all([fetchOnboardingQuestions('v4'),featureRequest<{answers:Record<string,string>}>('/onboarding-draft')])
      .then(([catalog,draft])=>{if(!current)return;setQuestions(catalog);setAnswers({version:'v4',...draft.answers});
        if(draft.answers.focus){setStarted(true);const next=catalog.findIndex(q=>!draft.answers[q.id]);setIndex(next<0?catalog.length-1:next);}
      }).catch(e=>{if(current)setError(e instanceof Error?e.message:'Could not load your setup.');})
      .finally(()=>{if(current)setLoading(false);});
    return()=>{current=false;};
  },[authUser?.id]);
  useEffect(()=>{if(started)heading.current?.focus();},[index,started]);
  const goals: string[]=JSON.parse(answers.goals||'[]');
  const question=questions[index];
  const select=(id:string)=>{
    if(!question)return;
    setAnswers(a=>({...a,[question.id]:id}));setError('');
    if(question.id==='best_time')setTime({early:'07:00',morning:'09:00',afternoon:'14:00',evening:'19:00'}[id]||'07:00');
    if(question.id==='focus'||question.id==='consistency')setIndex(i=>i+1);
  };
  const toggleGoal=(goal:string)=>setAnswers(a=>{const existing:string[]=JSON.parse(a.goals||'[]');return {...a,goals:JSON.stringify(existing.includes(goal)?existing.filter(g=>g!==goal):[...existing,goal].slice(0,10))};});
  const addGoal=()=>{const goal=customGoal.trim();if(!goal)return;if(goals.length>=10){setError('Choose up to ten goals.');return;}if(!goals.includes(goal))toggleGoal(goal);setCustomGoal('');};
  const saveExit=async()=>{setSubmitting(true);setError('');try{await featureRequest('/onboarding-draft','PUT',{answers});await logout();router.replace('/login');}catch(e){setError(e instanceof Error?e.message:'Could not save your setup.');setSubmitting(false);}};
  const finish=async()=>{
    setSubmitting(true);setError('');
    try{
      const finalAnswers={...answers};
      if(answers.check_in_style==='voice'){
        const due=zonedSchedule(date,time,timeZone);
        if(!due||due.getTime()<=Date.now())throw new Error('Choose a future date and time for your first call.');
        finalAnswers.first_check_in_at=due.toISOString();finalAnswers.timezone=timeZone;
      }
      await completeOnboarding(finalAnswers);setCallSaved(answers.check_in_style==='voice');
    }catch(e){setError(e instanceof Error?e.message:'Could not save your plan. Please try again.');}
    finally{setSubmitting(false);}
  };
  return <div className="v4-onboarding">
    <div className="v4-onboard-decoration" aria-hidden="true">{['3c3bad52c33cf436.svg','60f273e93385bbec.svg','14db9421fc40cc25.svg'].map(file=><img key={file} src={ASSET+file} alt="" />)}</div>
    <header><span className="v4-onboard-brand"><img src={ASSET+'43009e67282621e1.svg'} alt="" />BetterYou</span>
      {started&&!authUser?.onboardingCompleted&&<nav aria-label={`Step ${index+1} of ${questions.length}`}>{questions.map((q,i)=><span key={q.id} className={i<=index?'complete':''}/>)}</nav>}
      {!authUser?.onboardingCompleted&&<button onClick={()=>void saveExit()} disabled={loading||submitting}>Save & exit</button>}
    </header>
    {authUser?.onboardingCompleted ? <main className="v4-onboard-ready"><CoachEmblem/><h1>You’re all set{state.profile.name?`, ${state.profile.name}`:''}!</h1><p>Your goals are saved. Let’s take the first step.</p><ul>{state.goals.map(goal=><li key={goal.id}><span aria-hidden="true">✓</span>{goal.name}</li>)}</ul>{callSaved&&<p role="status">First call scheduled for {date} at {time} ({timeZone}).</p>}<button className="v4-onboard-primary" onClick={()=>router.replace('/planner')}>Start my week →</button></main> :
    !started ? <main className="v4-onboard-welcome"><BetterYouMark size={88}/><h1>Hello, I’m your coach.</h1><p>Let’s set up your first week. It takes about 60 seconds.</p><button className="v4-onboard-primary" disabled={loading||!questions.length} onClick={()=>setStarted(true)}>{loading?'Loading…':'Let’s go →'}</button></main> :
    <main className="v4-onboard-questions" aria-busy={submitting}>
      <div className="v4-onboard-question"><CoachEmblem/><h1 ref={heading} tabIndex={-1}>{question?.question||'Loading your setup…'}</h1></div>
      {question?.id==='goals' ? <><div className="v4-onboard-goals">{[...new Set([...question.options.map(o=>o.label),...goals])].map(goal=><button key={goal} aria-pressed={goals.includes(goal)} disabled={submitting} onClick={()=>toggleGoal(goal)}>{goals.includes(goal)?'✓ ':''}{goal}</button>)}</div><form className="v4-onboard-custom" onSubmit={e=>{e.preventDefault();addGoal();}}><input aria-label="Your own goal" placeholder="Add your own goal…" maxLength={200} value={customGoal} onChange={e=>setCustomGoal(e.target.value)} disabled={submitting}/><button disabled={submitting||!customGoal.trim()}>Add</button></form><p className="v4-onboard-hint">{goals.length} selected · Choose up to 10</p></> :
      <div className={`v4-onboard-options options-${question?.id}`}>{question?.options.map(option=><button key={option.id} aria-pressed={answers[question.id]===option.id} disabled={submitting} onClick={()=>select(option.id)}><OptionIcon id={option.id}/><span><strong>{option.label}</strong>{option.description&&<small>{option.description}</small>}</span>{answers[question.id]===option.id&&<span className="v4-onboard-check" aria-hidden="true">✓</span>}</button>)}</div>}
      {question?.id==='focus'&&<p className="v4-onboard-hint">Tap one to continue</p>}
      {question?.id==='best_time'&&answers.best_time&&<div className="v4-onboard-preference"><CoachEmblem/><p>Nice — {time} works for you.<small>You can change this anytime.</small></p></div>}
      {question?.id==='check_in_style'&&answers.check_in_style==='voice'&&<section className="v4-onboard-firstcall"><div><small>First check-in</small><strong>{date} · {time}</strong><small>{timeZone}</small></div><button onClick={()=>setEditingTime(!editingTime)}>Change</button>{editingTime&&<div className="v4-onboard-time"><label>Date<input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label><label>Time<input type="time" value={time} onChange={e=>setTime(e.target.value)}/></label></div>}<p>Build my plan schedules this call. Keep the app available to receive it; your call can last longer than two minutes.</p></section>}
      {question?.id==='check_in_style'&&answers.check_in_style&&answers.check_in_style!=='voice'&&<p className="v4-onboard-hint" role="status">We’ll save your preference. Automatic message check-ins and missed-message calls are not available yet; no call will be scheduled.</p>}
      <footer>{index>0&&<button disabled={submitting} onClick={()=>setIndex(i=>i-1)}>← Back</button>}
        {question&&['best_time','goals'].includes(question.id)&&<button className="v4-onboard-primary" disabled={submitting||(question.id==='goals'?!goals.length:!answers[question.id])} onClick={()=>setIndex(i=>i+1)}>Continue →</button>}
        {question?.id==='check_in_style'&&<button className="v4-onboard-primary" disabled={submitting||!answers.check_in_style} onClick={()=>void finish()}>{submitting?'Saving your plan…':'Build my plan'}</button>}
      </footer>
    </main>}
    {error&&<div className="v4-onboard-error" role="alert">{error}{!questions.length&&<button onClick={()=>window.location.reload()}>Try again</button>}</div>}
  </div>;
}
