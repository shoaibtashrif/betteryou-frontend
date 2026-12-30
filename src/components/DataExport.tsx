'use client';
import {useState} from 'react';
import {downloadUserExport} from '@/lib/userFeatures';
export default function DataExport(){
 const [busy,setBusy]=useState(false);const [message,setMessage]=useState('');const [error,setError]=useState('');
 return <><div className="v4-privacy-note">Your export contains your account’s coaching data. Keep the downloaded file somewhere private.</div><section className="v4-data-card"><span className="v3-mono-label">YOUR DATA</span><h3>Export your data</h3><p>Download your profile, conversations, planner, habits, memories and call history as JSON.</p><button disabled={busy} className="v3-pill-btn" onClick={async()=>{setBusy(true);setMessage('');setError('');try{await downloadUserExport();setMessage('Your export was generated. Download started.');}catch(e){setError(e instanceof Error?e.message:'Export failed');}finally{setBusy(false);}}}>{busy?'Preparing export…':'Request export ↓'}</button>{message&&<p role="status">{message}</p>}{error&&<p role="alert">{error}</p>}</section></>;
}
