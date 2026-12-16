'use client';
import {useState} from 'react';
import {deleteOwnAccount} from '@/lib/apiClient';

export default function DeleteAccount() {
  const [open,setOpen]=useState(false);
  const [password,setPassword]=useState('');
  const [confirmation,setConfirmation]=useState('');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  return <section className="delete-account">
    <h2>Delete account</h2>
    <p>Permanently delete your account, chats, memories, planner, tracker and scheduled calls. This also stops future subscription billing and ends access immediately, without an automatic refund. This cannot be undone.</p>
    {!open ? <button type="button" className="btn btn-danger" onClick={()=>setOpen(true)}>Delete my account</button> :
      <form onSubmit={async event=>{
        event.preventDefault();
        if(busy||confirmation!=='DELETE'||!password)return;
        setBusy(true);setError('');
        try {await deleteOwnAccount(password,confirmation);window.location.assign('/login');}
        catch(error){setError(error instanceof Error?error.message:'Deletion failed');setBusy(false);}
      }}>
        <label>Current password<input type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} required disabled={busy}/></label>
        <label>Type DELETE to confirm<input value={confirmation} onChange={e=>setConfirmation(e.target.value)} autoComplete="off" required disabled={busy}/></label>
        {error&&<p role="alert">{error}</p>}
        <button className="btn btn-danger" disabled={busy||confirmation!=='DELETE'||!password}>{busy?'Deleting…':'Permanently delete account'}</button>
        <button type="button" className="btn" disabled={busy} onClick={()=>{setOpen(false);setPassword('');setConfirmation('');setError('');}}>Cancel</button>
      </form>}
  </section>;
}
