'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useAppContext } from '@/context/AppContext';
import {callSchedulesApi,type CallSchedule} from '@/lib/outboundCalls';

export default function V3TopUtility() {
  const { state, authUser } = useAppContext();
  const [open, setOpen] = useState(false);
  const popRef = useRef<HTMLDivElement>(null);
  const [calls,setCalls]=useState<CallSchedule[]>([]);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState('');
  useEffect(()=>{if(!open)return;let alive=true;setLoading(true);callSchedulesApi().then(data=>{if(alive){setCalls(data.schedules.filter(call=>call.status==='scheduled').sort((a,b)=>Date.parse(a.dueAt)-Date.parse(b.dueAt)).slice(0,3));setError('');}}).catch(e=>{if(alive)setError(e.message);}).finally(()=>{if(alive)setLoading(false);});return()=>{alive=false;};},[open]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (popRef.current && !popRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    const escape=(e:KeyboardEvent)=>{if(e.key==='Escape')setOpen(false);};
    document.addEventListener('keydown',escape);
    return () => {document.removeEventListener('mousedown', onDown);document.removeEventListener('keydown',escape);};
  }, [open]);

  const displayName = state.profile.name || authUser?.name || 'User';
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase() || 'U';

  return (
    <div className="v3-top-utility" ref={popRef}>
      <button
        type="button"
        className="v3-util-circle"
        aria-label="Notifications"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
      </button>

      {open && (
        <div className="v3-notif-popover" role="dialog" aria-label="Notifications">
          <div className="v3-notif-head">
            <strong>Notifications</strong>
            <Link href="/settings?tab=notifications" onClick={()=>setOpen(false)}>Settings</Link>
          </div>
          <div className="v3-notif-body">
            {loading?<p role="status">Loading reminders…</p>:error?<p role="alert">{error}</p>:calls.length?calls.map(call=><Link className="v3-notif-item" href="/calls" key={call.id} onClick={()=>setOpen(false)}><div><strong>{call.title}</strong><small>{new Date(call.dueAt).toLocaleString([], {timeZone:call.timezone})} · {call.timezone}</small></div></Link>):<p>No upcoming call reminders.</p>}
          </div>
        </div>
      )}

      <Link href="/profile" className="v3-util-avatar" title={displayName} aria-label={`Profile: ${displayName}`}>
        {initials}
      </Link>
    </div>
  );
}
