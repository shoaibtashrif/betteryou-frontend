'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {featureRequest,type NotificationPreferences} from '@/lib/userFeatures';
import {useAppContext} from '@/context/AppContext';
export default function NotificationSettings(){
  const {state}=useAppContext();
  const [data,setData]=useState<NotificationPreferences|null>(null);const [error,setError]=useState('');const [busy,setBusy]=useState(false);
  useEffect(()=>{let alive=true;featureRequest<NotificationPreferences>('/notifications').then(result=>{if(alive)setData(result);}).catch(e=>{if(alive)setError(e.message);});return()=>{alive=false;};},[]);
  const save=async(value:boolean)=>{setBusy(true);setError('');try{await featureRequest('/notifications','PUT',{checkInPush:value});setData(current=>current?{...current,checkInPush:value}:current);}catch(e){setError(e instanceof Error?e.message:'Unable to save');}finally{setBusy(false);}};
  return <><h2>Notifications</h2><p className="v4-muted">Choose how BetterYou reminds you. Web check-in notifications require the app to be open.</p>{error&&<p role="alert">{error}</p>}<div className="v4-notifications"><div className="v4-notification-row"><span /><span>PUSH</span><span>EMAIL</span></div>{['Check-in reminders','Missed calls','Streaks & progress','Weekly review','Planner reminders'].map((name,index)=><div className="v4-notification-row" key={name}><span>{name}{index>0&&<small>Delivery not available yet</small>}</span><input type="checkbox" role="switch" aria-label={name+' push'} disabled={index!==0||busy||!data?.capabilities.checkInPush} checked={index===0&&Boolean(data?.checkInPush)} onChange={e=>void save(e.target.checked)} /><input type="checkbox" role="switch" aria-label={name+' email — unavailable'} checked={false} disabled /></div>)}</div><p className="v4-muted">Email reminders are not available yet.</p><section className="v4-data-card"><h3>Morning summary</h3><p>Not available yet. Your time zone: {state.profile.timezone}.</p><Link href="/calls" className="v3-pill-btn">Configure calls →</Link></section></>;
}
