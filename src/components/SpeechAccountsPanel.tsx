'use client';
import SpeechCreditMeter from './SpeechCreditMeter';
import MonthlyUsageCharts from './MonthlyUsageCharts';
import { useEffect, useState } from 'react';
type Account={id:string;provider:string;label:string;maskedKey:string;model:string;voiceId:string};
type VoiceItem={id:string;name:string;description?:string};
type Payload={accounts:Account[];settings:{tts_account_id:string|null;stt_account_id:string|null;admin_tts_account_id?:string|null;admin_stt_account_id?:string|null};defaults:Record<string,string>;kokoroCatalog?:{models:string[];voices:VoiceItem[]};azureEdgeCatalog?:{models:string[];voices:VoiceItem[]};deepgramTtsCatalog?:{models:string[];voices:VoiceItem[]};inworldCatalog?:{models:string[];voices:VoiceItem[]};grokTtsCatalog?:{models:string[];voices:VoiceItem[]};pocketTtsCatalog?:{models:string[];voices:VoiceItem[]};neuphonicCatalog?:{models:string[];voices:VoiceItem[]};vibevoiceCatalog?:{models:string[];voices:VoiceItem[]}};
const providerLabel=(p:string)=>p==='pocket_tts'?'Pocket TTS (Kyutai · Free CPU)':p==='neuphonic'?'Neuphonic (NeuTTS / Cloud)':p==='vibevoice'?'Microsoft VibeVoice':p==='inworld'?'Inworld TTS (WebSocket)':p==='grok_tts'?'Grok (xAI) TTS (WebSocket)':p==='deepgram_tts'?'Deepgram Aura-2 (WebSocket TTS)':p==='azure_edge'?'Microsoft Neural TTS (Edge/Azure)':p==='kokoro'?'DeepInfra GPU · Neural TTS':p==='elevenlabs'?'ElevenLabs':p==='cartesia'?'Cartesia':p==='google_live'?'Google Live':'Deepgram';
const ORPHEUS_IDS=new Set(['dan','leo','zac','tara','leah','jess','mia','zoe']);
function filterVoicesForModel(provider:string,model:string,voices:VoiceItem[]):VoiceItem[]{
 if(provider!=='kokoro')return voices;
 const m=(model||'').toLowerCase();
 if(m.includes('orpheus'))return voices.filter(v=>ORPHEUS_IDS.has(v.id));
 if(m.includes('chatterbox'))return voices.filter(v=>v.id==='chatterbox_default');
 return voices.filter(v=>!ORPHEUS_IDS.has(v.id)&&v.id!=='chatterbox_default');
}
export default function SpeechAccountsPanel(){
 const [data,setData]=useState<Payload|null>(null),[busy,setBusy]=useState(false),[notice,setNotice]=useState('');
 const [voiceUsage,setVoiceUsage]=useState<{month:string;turns:number;activeUsers:number;llmInputTokens:number;llmOutputTokens:number;sttMinutes:number;ttsChars:number;llmCostUsd:number;sttCostUsd:number;ttsCostUsd:number;totalCostUsd:number;avgCostPerUserUsd:number;byTtsProvider:{provider:string;turns:number;ttsChars:number;ttsCostUsd:number}[]}|null>(null);
 const [adding,setAdding]=useState(false);
 const [draft,setDraft]=useState({provider:'inworld',label:'Inworld TTS',apiKey:'',model:'inworld-tts-2-flash',voiceId:'Arthur'});
 const [selected,setSelected]=useState<Account|null>(null),[catalog,setCatalog]=useState<{models:string[];voices:VoiceItem[]}>({models:[],voices:[]});
 async function request(path:string,method='GET',body?:unknown){const r=await fetch('/api/v1/admin/'+path,{method,headers:{'Content-Type':'application/json',Authorization:'Bearer '+localStorage.getItem('sergeant_ai_session_token')},body:body===undefined?undefined:JSON.stringify(body)});const v=await r.json();if(!r.ok)throw new Error(v.error||'Speech settings request failed');return v;}
 useEffect(()=>{let active=true;void request('speech-accounts').then(v=>{if(active)setData(v);}).catch(e=>{if(active)setNotice(e.message);});void request('voice-usage').then(v=>{if(active)setVoiceUsage(v);}).catch(()=>{});return()=>{active=false;};},[]);
 async function run(action:()=>Promise<void>){setBusy(true);setNotice('');try{await action();}catch(e){setNotice(e instanceof Error?e.message:'Request failed');}finally{setBusy(false);}}
 const [voiceScope,setVoiceScope]=useState<'user'|'admin'>('user');
 const activeName=(kind:'tts'|'stt',scope:'user'|'admin'='user')=>{const key=scope==='admin'?(kind==='tts'?'admin_tts_account_id':'admin_stt_account_id'):(kind==='tts'?'tts_account_id':'stt_account_id');const targetId=data?.settings?.[key];if(scope==='admin'&&!targetId)return 'Same as Live Users';const a=data?.accounts.find(acc=>acc.id===targetId);if(!a)return kind==='tts'?'Cartesia · server default':'Deepgram · server default';const vName=a.provider==='kokoro'?data?.kokoroCatalog?.voices.find(v=>v.id===a.voiceId)?.name||a.voiceId:a.provider==='azure_edge'?data?.azureEdgeCatalog?.voices.find(v=>v.id===a.voiceId)?.name||a.voiceId:a.provider==='deepgram_tts'?data?.deepgramTtsCatalog?.voices.find(v=>v.id===a.voiceId)?.name||a.voiceId:a.voiceId;return `${a.label}${vName?` (${vName.split(' — ')[0]})`:''}`;};
 const kokoroVoices=data?.kokoroCatalog?.voices||[];
 const kokoroModels=data?.kokoroCatalog?.models||['hexgrad/Kokoro-82M','canopylabs/orpheus-3b-0.1-ft','ResembleAI/chatterbox-turbo'];
 const azureEdgeVoices=data?.azureEdgeCatalog?.voices||[];
 const azureEdgeModels=data?.azureEdgeCatalog?.models||['edge-neural-free','azure-neural-pcm-24k'];
 const deepgramTtsVoices=data?.deepgramTtsCatalog?.voices||[];
 const deepgramTtsModels=data?.deepgramTtsCatalog?.models||['aura-2'];
 const inworldVoices=data?.inworldCatalog?.voices||[];
 const inworldModels=data?.inworldCatalog?.models||['inworld-tts-2-flash','inworld-tts-2','inworld-tts-1.5-mini','inworld-tts-1.5-max'];
 const grokTtsVoices=data?.grokTtsCatalog?.voices||[];
 const grokTtsModels=data?.grokTtsCatalog?.models||['grok-tts'];
 const pocketTtsVoices=data?.pocketTtsCatalog?.voices||[];
 const pocketTtsModels=data?.pocketTtsCatalog?.models||['pocket-tts-local'];
 const neuphonicVoices=data?.neuphonicCatalog?.voices||[];
 const neuphonicModels=data?.neuphonicCatalog?.models||['neuphonic-cloud','neutts-air','neutts-nano'];
 const vibevoiceVoices=data?.vibevoiceCatalog?.voices||[];
 const vibevoiceModels=data?.vibevoiceCatalog?.models||['VibeVoice-Realtime-0.5B','VibeVoice-1.5B'];
 const draftVoices=draft.provider==='pocket_tts'?pocketTtsVoices:draft.provider==='neuphonic'?neuphonicVoices:draft.provider==='vibevoice'?vibevoiceVoices:draft.provider==='inworld'?inworldVoices:draft.provider==='grok_tts'?grokTtsVoices:draft.provider==='deepgram_tts'?deepgramTtsVoices:draft.provider==='azure_edge'?azureEdgeVoices:filterVoicesForModel(draft.provider,draft.model,kokoroVoices);
 const selectedVoices=selected?filterVoicesForModel(selected.provider,selected.model,catalog.voices):[];
 return <section className="speech-panel" aria-label="Speech accounts">
 <section className="command-card command-voice-stack">
 <div className="command-card-heading command-scope-header">
  <div>
   <h2>Active voice stack</h2>
   <p>{voiceScope==='admin'?'Admin-only sandbox for testing voices without impacting live users.':'Choose who listens and which voice speaks for all live users.'}</p>
  </div>
  <div className="command-scope-tabs" role="tablist" aria-label="Voice stack scope">
   <button type="button" role="tab" aria-selected={voiceScope==='user'} className={voiceScope==='user'?'is-active':''} onClick={()=>setVoiceScope('user')}>Live Users</button>
   <button type="button" role="tab" aria-selected={voiceScope==='admin'} className={voiceScope==='admin'?'is-active':''} onClick={()=>setVoiceScope('admin')}>Admin Testing</button>
  </div>
 </div>
 <div className={`command-scope-banner ${voiceScope==='admin'?'is-admin':'is-live'}`}>
  <span className="command-scope-dot" aria-hidden="true" />
  <span>{voiceScope==='admin'?'Admin Testing scope — changes below ONLY apply to Admin accounts. Live Users stay untouched.':'Live Users scope — changes below apply to all regular users on the next call or turn.'}</span>
 </div>
 <div className="speech-summary">{(['tts','stt'] as const).map(kind=>{const settingKey=voiceScope==='admin'?(kind==='tts'?'admin_tts_account_id':'admin_stt_account_id'):(kind==='tts'?'tts_account_id':'stt_account_id');const isInherited=voiceScope==='admin'&&!data?.settings?.[settingKey];return <div className="speech-summary-card" key={kind}><div className="speech-summary-top"><span className="speech-summary-eyebrow">{kind==='tts'?'SPEAKING VOICE · TTS':'SPEECH RECOGNITION · STT'}</span><span className={`speech-status-chip ${isInherited?'is-mirror':'is-live'}`}>{isInherited?'Mirroring Live':voiceScope==='admin'?'Admin Override':'Live'}</span></div><strong>{data?activeName(kind,voiceScope):'Loading…'}</strong><small>{voiceScope==='admin'?`Live Users: ${data?activeName(kind,'user'):'…'}`:(data?.settings?.[kind==='tts'?'admin_tts_account_id':'admin_stt_account_id']?`Admin Sandbox: ${activeName(kind,'admin')}`:(kind==='tts'?'Changes apply to the next response':'Changes apply to new calls'))}</small><select aria-label={`${voiceScope==='admin'?'Admin testing':'Live users'} ${kind==='tts'?'voice':'transcription'} account`} disabled={busy||!data} value={data?.settings?.[settingKey]||''} onChange={e=>{const id=e.target.value;void run(async()=>{const account=data?.accounts.find(a=>a.id===id);if(account&&(!account.model||(kind==='tts'&&!account.voiceId))){setCatalog(await request('speech-accounts/'+id+'/catalog'));setSelected({...account});setNotice('Choose a model and voice below, then Save & activate.');return;}setData(await request('speech-selection','PUT',{kind,scope:voiceScope,id:id||null,...(account?{model:account.model,voiceId:account.voiceId}:{})}));setNotice((voiceScope==='admin'?'Admin Testing ':'Live Users ')+(kind==='tts'?'voice':'transcription')+' account updated.');});}}><option value="">{voiceScope==='admin'?'Same as Live Users':'Server default'}</option>{data?.accounts.filter(a=>(a.provider==='deepgram')===(kind==='stt')).map(a=><option key={a.id} value={a.id}>{a.label}</option>)}</select></div>;})}</div></section>
 {voiceUsage && (
  <details className="command-card command-voice-cost"><summary>Voice usage &amp; costs</summary>
   <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
    <strong>Voice Usage &amp; Cost Breakdown ({voiceUsage.month} UTC)</strong>
    <small style={{ opacity: 0.8 }}>{voiceUsage.turns.toLocaleString()} turns · {voiceUsage.activeUsers} active user{voiceUsage.activeUsers === 1 ? '' : 's'} · Avg/user: ${voiceUsage.avgCostPerUserUsd.toFixed(4)}</small>
   </div>
   <div className="speech-summary" style={{ marginBottom: 0 }}>
    <div className="speech-summary-card">
     <span>Voice LLM (Input / Output)</span>
     <strong>${voiceUsage.llmCostUsd.toFixed(4)}</strong>
     <small>{voiceUsage.llmInputTokens.toLocaleString()} in / {voiceUsage.llmOutputTokens.toLocaleString()} out</small>
    </div>
    <div className="speech-summary-card">
     <span>STT (Deepgram)</span>
     <strong>${voiceUsage.sttCostUsd.toFixed(4)}</strong>
     <small>{voiceUsage.sttMinutes.toFixed(2)} mins</small>
    </div>
    <div className="speech-summary-card">
     <span>TTS (Characters)</span>
     <strong>${voiceUsage.ttsCostUsd.toFixed(4)}</strong>
     <small>{voiceUsage.ttsChars.toLocaleString()} chars</small>
    </div>
    <div className="speech-summary-card">
     <span>Total Voice Cost</span>
     <strong>${voiceUsage.totalCostUsd.toFixed(4)}</strong>
     <small>Est. monthly per-user tracking</small>
    </div>
   </div>
   {voiceUsage.byTtsProvider.length > 0 && (
    <div style={{ marginTop: 8, fontSize: '0.84rem', opacity: 0.85 }}>
     By TTS provider: {voiceUsage.byTtsProvider.map(p => `${providerLabel(p.provider)}: ${p.ttsChars.toLocaleString()} chars ($${p.ttsCostUsd.toFixed(4)})`).join(' · ')}
    </div>
   )}
  </details>
 )}
 <div className="command-credit-grid">
 {data?.accounts.map(a=><SpeechCreditMeter key={a.id} id={a.id} label={a.label} provider={a.provider}/>)}
 {data && !data.settings.tts_account_id && <SpeechCreditMeter id="env:cartesia" label="Server default" provider="cartesia"/>}
 {data && !data.accounts.some(a=>a.provider==='elevenlabs') && <p className="settings-notice">ElevenLabs is not connected. Add its API account below to use its voices and see its credit balance.</p>}
 {data && !data.settings.stt_account_id && <SpeechCreditMeter id="env:deepgram" label="Server default" provider="deepgram"/>}
 </div>
 <MonthlyUsageCharts/>
 <section className="command-card command-saved-accounts">
 <div className="speech-heading"><div><h3>Saved accounts</h3><p>Keys stay encrypted. Select Configure to choose a model and activate an account.</p></div><button className="admin-primary" type="button" onClick={()=>setAdding(!adding)} disabled={busy}>{adding?'Close form':'+ Add account'}</button></div>
 <fieldset disabled={busy} className="speech-controls">
 {adding&&<div className="speech-add-form">
 <label htmlFor="speech-provider">Provider<select id="speech-provider" value={draft.provider} onChange={e=>{const p=e.target.value;const nextModel=data?.defaults[p]||(p==='pocket_tts'?'pocket-tts-local':p==='neuphonic'?'neuphonic-cloud':p==='vibevoice'?'VibeVoice-Realtime-0.5B':p==='inworld'?'inworld-tts-2-flash':p==='grok_tts'?'grok-tts':p==='deepgram_tts'?'aura-2':p==='azure_edge'?'edge-neural-free':p==='kokoro'?'hexgrad/Kokoro-82M':'');const nextVoices=p==='pocket_tts'?pocketTtsVoices:p==='neuphonic'?neuphonicVoices:p==='vibevoice'?vibevoiceVoices:p==='inworld'?inworldVoices:p==='grok_tts'?grokTtsVoices:p==='deepgram_tts'?deepgramTtsVoices:p==='azure_edge'?azureEdgeVoices:filterVoicesForModel(p,nextModel,kokoroVoices);setDraft({...draft,provider:p,label:p==='pocket_tts'?'Pocket TTS (Kyutai · Free CPU)':p==='neuphonic'?'Neuphonic (NeuTTS)':p==='vibevoice'?'Microsoft VibeVoice':p==='inworld'?'Inworld TTS':p==='grok_tts'?'Grok (xAI) TTS':p==='deepgram_tts'?'Deepgram Aura-2 (WebSocket TTS)':p==='azure_edge'?'Microsoft Neural TTS (Free Edge)':p==='kokoro'?'DeepInfra GPU (Kokoro / Orpheus)':p==='elevenlabs'?'ElevenLabs':p==='cartesia'?'Cartesia':'',apiKey:'',model:nextModel,voiceId:p==='pocket_tts'?(nextVoices[0]?.id||'marius'):p==='neuphonic'?(nextVoices[0]?.id||'dave'):p==='vibevoice'?(nextVoices[0]?.id||'Carter'):p==='inworld'?(nextVoices[0]?.id||'Arthur'):p==='grok_tts'?(nextVoices[0]?.id||'rex'):p==='deepgram_tts'?(nextVoices[0]?.id||'aura-2-apollo-en'):p==='azure_edge'?(nextVoices[0]?.id||'en-US-AndrewMultilingualNeural'):p==='kokoro'?(nextVoices[0]?.id||'am_fenrir'):''});}}><option value="pocket_tts">Pocket TTS (Kyutai) · Free Local CPU (~200ms)</option><option value="neuphonic">Neuphonic · NeuTTS Air/Nano or Cloud API</option><option value="vibevoice">Microsoft VibeVoice · Realtime-0.5B (GPU / Upgraded Server)</option><option value="inworld">Inworld TTS · Real-Time WebSocket (40–90ms)</option><option value="grok_tts">Grok (xAI) TTS · Real-Time WebSocket ($15/1M)</option><option value="elevenlabs">ElevenLabs · Studio Voice</option><option value="cartesia">Cartesia Sonic · Real-Time Voice</option><option value="deepgram_tts">Deepgram Aura-2 · Real-Time WebSocket TTS (~135ms)</option><option value="azure_edge">Microsoft Neural TTS · Free Edge / Official Azure</option><option value="kokoro">DeepInfra GPU · Kokoro / Orpheus / Chatterbox</option><option value="google_live">Google Live · Real-Time Voice</option><option value="deepgram">Deepgram · Transcription (STT)</option></select></label>
 <label htmlFor="speech-label">Account name<input id="speech-label" value={draft.label} maxLength={80} onChange={e=>setDraft({...draft,label:e.target.value})} placeholder="e.g. Pocket TTS (Kyutai)" /></label>
 {draft.provider==='pocket_tts'?<>
  <label htmlFor="speech-pocket-model">Model<select id="speech-pocket-model" value={draft.model} onChange={e=>setDraft({...draft,model:e.target.value})}>{pocketTtsModels.map(m=><option key={m} value={m}>{m}</option>)}</select></label>
  <label htmlFor="speech-pocket-voice">Pocket TTS Voice ({draftVoices.length} free voices)<select id="speech-pocket-voice" value={draft.voiceId} onChange={e=>setDraft({...draft,voiceId:e.target.value})}>{draftVoices.map(v=><option key={v.id} value={v.id}>{v.name}</option>)}</select></label>
  <label htmlFor="speech-key" className="speech-key-field">Server URL (optional — leave blank to use built-in local CPU engine)<input id="speech-key" type="text" value={draft.apiKey} onChange={e=>setDraft({...draft,apiKey:e.target.value})} placeholder="Optional: leave blank for built-in local Pocket TTS"/></label>
 </>:draft.provider==='neuphonic'?<>
  <label htmlFor="speech-neu-model">Model<select id="speech-neu-model" value={draft.model} onChange={e=>setDraft({...draft,model:e.target.value})}>{neuphonicModels.map(m=><option key={m} value={m}>{m}</option>)}</select></label>
  <label htmlFor="speech-neu-voice">Voice ({draftVoices.length} starter voices — cloud voices load in Configure)<select id="speech-neu-voice" value={draft.voiceId} onChange={e=>setDraft({...draft,voiceId:e.target.value})}>{draftVoices.map(v=><option key={v.id} value={v.id}>{v.name}</option>)}</select></label>
  <label htmlFor="speech-key" className="speech-key-field">Neuphonic API Key OR Self-Hosted NeuTTS Server URL<input id="speech-key" type="password" autoComplete="new-password" value={draft.apiKey} onChange={e=>setDraft({...draft,apiKey:e.target.value})} placeholder="Paste Neuphonic API key OR http://your-server:8000"/></label>
 </>:draft.provider==='vibevoice'?<>
  <label htmlFor="speech-vv-model">Model<select id="speech-vv-model" value={draft.model} onChange={e=>setDraft({...draft,model:e.target.value})}>{vibevoiceModels.map(m=><option key={m} value={m}>{m}</option>)}</select></label>
  <label htmlFor="speech-vv-voice">VibeVoice Speaker ({draftVoices.length} voices)<select id="speech-vv-voice" value={draft.voiceId} onChange={e=>setDraft({...draft,voiceId:e.target.value})}>{draftVoices.map(v=><option key={v.id} value={v.id}>{v.name}</option>)}</select></label>
  <label htmlFor="speech-key" className="speech-key-field">VibeVoice Server URL (GPU / 8–16 GB RAM host)<input id="speech-key" type="text" value={draft.apiKey} onChange={e=>setDraft({...draft,apiKey:e.target.value})} placeholder="e.g. http://your-gpu-server:8000"/></label>
 </>:draft.provider==='inworld'?<>
  <label htmlFor="speech-iw-model">Model<select id="speech-iw-model" value={draft.model} onChange={e=>setDraft({...draft,model:e.target.value})}>{inworldModels.map(m=><option key={m} value={m}>{m}</option>)}</select></label>
  <label htmlFor="speech-iw-voice">Starter Voice (all live account voices load in Configure)<select id="speech-iw-voice" value={draft.voiceId} onChange={e=>setDraft({...draft,voiceId:e.target.value})}>{draftVoices.map(v=><option key={v.id} value={v.id}>{v.name}</option>)}</select></label>
  <label htmlFor="speech-key" className="speech-key-field">Inworld Basic API Key (Base64)<input id="speech-key" type="password" autoComplete="new-password" value={draft.apiKey} onChange={e=>setDraft({...draft,apiKey:e.target.value})} placeholder="Paste Inworld Base64 API key"/></label>
 </>:draft.provider==='grok_tts'?<>
  <label htmlFor="speech-grok-model">Model<select id="speech-grok-model" value={draft.model} onChange={e=>setDraft({...draft,model:e.target.value})}>{grokTtsModels.map(m=><option key={m} value={m}>{m}</option>)}</select></label>
  <label htmlFor="speech-grok-voice">Grok Voice ({draftVoices.length} voices)<select id="speech-grok-voice" value={draft.voiceId} onChange={e=>setDraft({...draft,voiceId:e.target.value})}>{draftVoices.map(v=><option key={v.id} value={v.id}>{v.name}</option>)}</select></label>
  <label htmlFor="speech-key" className="speech-key-field">xAI (Grok) API Key<input id="speech-key" type="password" autoComplete="new-password" value={draft.apiKey} onChange={e=>setDraft({...draft,apiKey:e.target.value})} placeholder="xai-..."/></label>
 </>:draft.provider==='deepgram_tts'?<>
  <label htmlFor="speech-dg-model">Model<select id="speech-dg-model" value={draft.model} onChange={e=>setDraft({...draft,model:e.target.value})}>{deepgramTtsModels.map(m=><option key={m} value={m}>{m}</option>)}</select></label>
  <label htmlFor="speech-dg-voice">Deepgram Aura-2 Voice ({draftVoices.length} voices)<select id="speech-dg-voice" value={draft.voiceId} onChange={e=>setDraft({...draft,voiceId:e.target.value})}>{draftVoices.map(v=><option key={v.id} value={v.id}>{v.name}</option>)}</select></label>
  <label htmlFor="speech-key" className="speech-key-field">Deepgram API key (optional — leave blank to share your active Deepgram STT key)<input id="speech-key" type="password" autoComplete="new-password" value={draft.apiKey} onChange={e=>setDraft({...draft,apiKey:e.target.value})} placeholder="Optional: leave blank to reuse Deepgram STT key"/></label>
 </>:draft.provider==='azure_edge'?<>
  <label htmlFor="speech-edge-model">Mode<select id="speech-edge-model" value={draft.model} onChange={e=>setDraft({...draft,model:e.target.value})}>{azureEdgeModels.map(m=><option key={m} value={m}>{m==='edge-neural-free'?'Free Edge Neural (No API Key)':'Official Azure Speech (Requires KEY:REGION)'}</option>)}</select></label>
  <label htmlFor="speech-edge-voice">Microsoft Neural Voice ({draftVoices.length} voices)<select id="speech-edge-voice" value={draft.voiceId} onChange={e=>setDraft({...draft,voiceId:e.target.value})}>{draftVoices.map(v=><option key={v.id} value={v.id}>{v.name}</option>)}</select></label>
  <label htmlFor="speech-key" className="speech-key-field">Azure Speech Key:Region (optional — leave blank for 100% Free Edge TTS)<input id="speech-key" type="password" autoComplete="new-password" value={draft.apiKey} onChange={e=>setDraft({...draft,apiKey:e.target.value})} placeholder="Optional: YOUR_KEY:eastus"/></label>
 </>:draft.provider==='kokoro'?<>
  <label htmlFor="speech-kokoro-model">Model<select id="speech-kokoro-model" value={draft.model} onChange={e=>{const nextModel=e.target.value;const nextVoices=filterVoicesForModel('kokoro',nextModel,kokoroVoices);setDraft({...draft,model:nextModel,voiceId:nextVoices.some(v=>v.id===draft.voiceId)?draft.voiceId:(nextVoices[0]?.id||'')});}}>{kokoroModels.map(m=><option key={m} value={m}>{m}</option>)}</select></label>
  <label htmlFor="speech-kokoro-voice">Voice ({draftVoices.length} voices)<select id="speech-kokoro-voice" value={draft.voiceId} onChange={e=>setDraft({...draft,voiceId:e.target.value})}>{draftVoices.map(v=><option key={v.id} value={v.id}>{v.name}</option>)}</select></label>
  <label htmlFor="speech-key" className="speech-key-field">DeepInfra API key (recommended for ~500ms GPU speed)<input id="speech-key" type="password" autoComplete="new-password" value={draft.apiKey} onChange={e=>setDraft({...draft,apiKey:e.target.value})} placeholder="sk-di-..."/></label>
 </>:<label htmlFor="speech-key" className="speech-key-field">API key<input id="speech-key" type="password" autoComplete="new-password" value={draft.apiKey} onChange={e=>setDraft({...draft,apiKey:e.target.value})} placeholder="Paste key securely"/></label>}
 <div className="speech-form-actions"><button className="admin-secondary" type="button" onClick={()=>setAdding(false)}>Cancel</button><button className="admin-primary" type="button" disabled={!draft.label.trim()||(draft.provider!=='kokoro'&&draft.provider!=='pocket_tts'&&draft.provider!=='azure_edge'&&draft.provider!=='deepgram_tts'&&draft.provider!=='neuphonic'&&draft.provider!=='vibevoice'&&!draft.apiKey.trim())||((draft.provider==='kokoro'||draft.provider==='pocket_tts'||draft.provider==='azure_edge'||draft.provider==='deepgram_tts'||draft.provider==='inworld'||draft.provider==='grok_tts'||draft.provider==='neuphonic'||draft.provider==='vibevoice')&&!draft.voiceId)} onClick={()=>void run(async()=>{const autoActivate=draft.provider==='kokoro'||draft.provider==='pocket_tts'||draft.provider==='azure_edge'||draft.provider==='deepgram_tts'||draft.provider==='inworld'||draft.provider==='grok_tts'||draft.provider==='neuphonic'||draft.provider==='vibevoice';setData(await request('speech-accounts','POST',{...draft,activate:autoActivate}));setDraft({...draft,label:draft.provider==='pocket_tts'?'Pocket TTS (Kyutai · Free CPU)':draft.provider==='neuphonic'?'Neuphonic (NeuTTS)':draft.provider==='vibevoice'?'Microsoft VibeVoice':draft.provider==='inworld'?'Inworld TTS':draft.provider==='grok_tts'?'Grok (xAI) TTS':draft.provider==='deepgram_tts'?'Deepgram Aura-2 (WebSocket TTS)':draft.provider==='azure_edge'?'Microsoft Neural TTS (Free Edge)':draft.provider==='kokoro'?'Kokoro Neural TTS':'',apiKey:''});setAdding(false);setNotice(autoActivate?'Voice account saved and activated! Click Configure anytime to switch models or voices.':'Account saved. Configure its model and voice to activate it.');})}>{busy?'Verifying…':draft.provider==='pocket_tts'?'Save & activate Pocket TTS':draft.provider==='neuphonic'?'Save & activate Neuphonic':draft.provider==='vibevoice'?'Save & activate VibeVoice':draft.provider==='inworld'?'Verify & activate Inworld TTS':draft.provider==='grok_tts'?'Verify & activate Grok TTS':draft.provider==='deepgram_tts'?'Save & activate Deepgram TTS':draft.provider==='azure_edge'?'Save & activate Microsoft TTS':draft.provider==='kokoro'?'Save & activate Kokoro':'Verify & save account'}</button></div>
 </div>}
 <div className="speech-account-groups">{(['tts','stt'] as const).map(kind=><section className="speech-account-group" key={kind}><h4>{kind==='tts'?'Voice accounts':'Transcription accounts'}</h4>
 {data?.accounts.filter(a=>(a.provider==='deepgram')===(kind==='stt')).map(a=>{const active=data.settings[kind==='tts'?'tts_account_id':'stt_account_id']===a.id;const voiceName=a.provider==='kokoro'?(kokoroVoices.find(v=>v.id===a.voiceId)?.name||a.voiceId):a.provider==='azure_edge'?(azureEdgeVoices.find(v=>v.id===a.voiceId)?.name||a.voiceId):a.provider==='deepgram_tts'?(deepgramTtsVoices.find(v=>v.id===a.voiceId)?.name||a.voiceId):a.voiceId;return <article className="speech-account" key={a.id}><div><strong>{a.label}</strong><span>{providerLabel(a.provider)} · {a.maskedKey}{voiceName?` · ${voiceName}`:''}</span><small className={active?'account-active':''}>{active?'Active account':'Available'}</small></div><div className="speech-account-actions"><button className="admin-secondary" type="button" onClick={()=>void run(async()=>{setCatalog(await request('speech-accounts/'+a.id+'/catalog'));setSelected({...a});})}>Configure</button><button className="admin-danger" type="button" disabled={active} aria-label={'Delete '+a.label} onClick={()=>{if(window.confirm('Delete '+a.label+'?'))void run(async()=>{setData(await request('speech-accounts/'+a.id,'DELETE'));if(selected?.id===a.id)setSelected(null);});}}>Delete</button></div></article>})}
 {data&&!data.accounts.some(a=>(a.provider==='deepgram')===(kind==='stt'))&&<p className="speech-empty">No saved accounts yet. The server default is in use.</p>}
 <button className="admin-text-button" type="button" onClick={()=>void run(async()=>{setData(await request('speech-selection','PUT',{kind,id:null}));setNotice('Switched to the server default '+(kind==='tts'?'voice':'transcription')+' account.');})}>Use server default</button>
 </section>)}</div>
 {selected&&<div className="speech-configure"><div className="speech-heading"><div><span className="admin-eyebrow">Configure account · {providerLabel(selected.provider)}</span><h3>{selected.label}</h3></div><button className="admin-secondary" type="button" onClick={()=>setSelected(null)}>Close</button></div><div className="speech-configure-fields"><label htmlFor="speech-model">Model<select id="speech-model" value={selected.model} onChange={e=>{const nextModel=e.target.value;const nextVoices=filterVoicesForModel(selected.provider,nextModel,catalog.voices);setSelected({...selected,model:nextModel,voiceId:nextVoices.some(v=>v.id===selected.voiceId)?selected.voiceId:(nextVoices[0]?.id||'')});}}><option value="">Choose model</option>{catalog.models.map(m=><option key={m} value={m}>{m}</option>)}</select></label>{selected.provider!=='deepgram'&&<label htmlFor="speech-voice">Voice ({selectedVoices.length} available)<select id="speech-voice" value={selected.voiceId} onChange={e=>setSelected({...selected,voiceId:e.target.value})}><option value="">Choose voice</option>{selectedVoices.map(v=><option key={v.id} value={v.id}>{v.name}</option>)}</select></label>}</div><div className="speech-form-actions"><small>Activating replaces the current {selected.provider==='deepgram'?'transcription':'voice'} account.</small><button className="admin-primary" type="button" disabled={!selected.model||(selected.provider!=='deepgram'&&!selected.voiceId)} onClick={()=>void run(async()=>{setData(await request('speech-selection','PUT',{kind:selected.provider==='deepgram'?'stt':'tts',id:selected.id,model:selected.model,voiceId:selected.voiceId}));setNotice(selected.label+' is now active.');setSelected(null);})}>Save & activate</button></div></div>}
 </fieldset>{busy&&<p role="status" className="settings-notice">Working…</p>}{notice&&<p role="status" className="settings-notice">{notice}</p>}
 </section>
 </section>;
}
