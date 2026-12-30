'use client';
import {useEffect,useState} from 'react';
import CallScheduler from './CallScheduler';
import IncomingCallStage from './IncomingCallStage';
import {useRouter} from 'next/navigation';
import {callSchedulesApi,CallSchedules} from '@/lib/outboundCalls';

export default function OutboundCalls({incoming=false}:{incoming?:boolean}) {
 const router=useRouter();
 const [data,setData]=useState<CallSchedules>(); const [error,setError]=useState('');
 const [busy,setBusy]=useState(false);
 const [hidden,setHidden]=useState<string|null>(null);
 const refresh=()=>callSchedulesApi().then(setData);
 useEffect(()=>{if(!incoming)return;let alive=true;const load=()=>{if(document.visibilityState==='hidden')return;void callSchedulesApi().then(d=>{if(alive)setData(d);}).catch(e=>{if(alive)setError(e.message);});};load();const t=setInterval(load,10000);document.addEventListener('visibilitychange',load);return()=>{alive=false;clearInterval(t);document.removeEventListener('visibilitychange',load);};},[incoming]);
 const perform=async(fn:()=>Promise<unknown>)=>{setBusy(true);setError('');try{await fn();await refresh();}catch(e){setError(e instanceof Error?e.message:'Unable to update calls');}finally{setBusy(false);}};
 const ringing=data?.enabled&&data.notifyCheckIn!==false?data.schedules.find(s=>s.status==='scheduled'&&s.id!==hidden&&Date.parse(s.dueAt)<=Date.parse(data.serverTime)):undefined;
 if(incoming) {
  if(!ringing || document.body.dataset.voiceActive==='true')return null;
  return <IncomingCallStage title={ringing.title} dueAt={ringing.dueAt} busy={busy} error={error}
    onDecline={()=>void perform(async()=>{await callSchedulesApi('/'+ringing.id+'/dismiss','POST');})}
    onAnswer={()=>{setHidden(ringing.id);if(window.location.pathname!=='/coach')sessionStorage.setItem('betteryou-call-return',JSON.stringify({url:window.location.pathname+window.location.search,scroll:window.scrollY}));router.push('/coach?outbound='+ringing.id);window.dispatchEvent(new CustomEvent('sergeant-outbound',{detail:ringing.id}));}}
    onMessage={()=>void perform(async()=>{await callSchedulesApi('/'+ringing.id+'/dismiss','POST');setHidden(ringing.id);router.push('/coach');})}
  />;
 }
 return <CallScheduler />;
}
