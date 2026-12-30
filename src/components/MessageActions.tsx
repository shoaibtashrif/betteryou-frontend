'use client';
import {useState} from 'react';
import type {ChatMessage} from '@/lib/types';
import V4Dialog from './V4Dialog';

export default function MessageActions({message,starred,reaction,disabled,onUpdate,onDelete,onReply}:{message:ChatMessage;starred:boolean;reaction:string|null;disabled:boolean;onUpdate:(patch:{starred?:boolean;reaction?:string|null;content?:string})=>Promise<void>;onDelete:()=>Promise<void>;onReply:()=>void}) {
  const [open,setOpen]=useState(false);const [editing,setEditing]=useState(false);const [draft,setDraft]=useState(message.content);const [busy,setBusy]=useState(false);const [error,setError]=useState('');
  const run=async(action:()=>Promise<void>)=>{setBusy(true);setError('');try{await action();setOpen(false);}catch(e){setError(e instanceof Error?e.message:'Unable to save');}finally{setBusy(false);}};
  return <div className="v4-message-actions" onKeyDown={e=>{if(e.key==='Escape')setOpen(false);}}>
    {reaction&&<button className="v4-reaction" aria-label="Remove reaction" disabled={disabled||busy} onClick={()=>void run(()=>onUpdate({reaction:null}))}>{reaction}</button>}
    {starred&&<span aria-label="Starred message">★</span>}
    <button className="v4-message-arrow" aria-label="Message actions" aria-expanded={open} disabled={disabled} onClick={()=>setOpen(!open)}>⌄</button>
    {open&&<div className="v4-message-menu" aria-label="Message actions"><div className="v4-reactions">{['👍','❤️','😂','😮','😢','🙏'].map(value=><button key={value} aria-label={'React '+value} disabled={busy} onClick={()=>void run(()=>onUpdate({reaction:value}))}>{value}</button>)}</div>
      <button onClick={()=>{onReply();setOpen(false);}}>Reply</button>
      <button onClick={()=>void run(()=>navigator.clipboard.writeText(message.content))}>Copy</button>
      <button disabled={busy} onClick={()=>void run(()=>onUpdate({starred:!starred}))}>{starred?'Unstar':'Star'}</button>
      {message.role==='user'&&<button onClick={()=>{setDraft(message.content);setEditing(true);setOpen(false);}}>Edit</button>}
      <button disabled={busy} onClick={()=>{if(window.confirm('Delete this message? This cannot be undone.'))void run(onDelete);}}>Delete</button>
    </div>}
    {error&&<small role="alert">{error}</small>}
    {editing&&<V4Dialog title="Edit message" onClose={()=>setEditing(false)}><form onSubmit={e=>{e.preventDefault();void run(async()=>{await onUpdate({content:draft});setEditing(false);});}}><label className="v4-field">Message<textarea autoFocus required maxLength={20000} rows={6} value={draft} onChange={e=>setDraft(e.target.value)} /></label><p className="v4-muted">This edits your saved message. It does not regenerate the coach’s reply.</p><footer><button type="button" className="v3-pill-btn" onClick={()=>setEditing(false)}>Cancel</button><button className="v3-pill-btn" disabled={busy||!draft.trim()}>Save</button></footer>{error&&<p role="alert">{error}</p>}</form></V4Dialog>}
  </div>;
}
