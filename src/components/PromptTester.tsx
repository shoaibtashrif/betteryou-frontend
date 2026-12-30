'use client';
import {useEffect,useRef,useState} from 'react';
import {ModelChoice} from './ModelLatencyPanel';
import {getAuthorizationHeaders} from '@/lib/apiClient';
import type {AdminAiSettingsPayload,AiSettings,AiProviderId} from '@/lib/types';
const scenarios=[
 {name:'Support before advice',message:'I feel overwhelmed and ashamed that I cannot keep up. Please listen before suggesting a plan.',history:[],avoid:''},
 {name:'Change reflection topic',message:"Let's talk about technology instead. I don't want reflection questions now.",history:[{role:'user',content:'Morning reflection'},{role:'assistant',content:'What are the top three things you are grateful for?'}],avoid:'What are the top three things\nHow can you be better today'},
 {name:'Do not trigger reflection',message:'Read, reflect and empower: I am a landscape designer working for 3–4 years.',history:[],avoid:'morning reflection\nWhat are the top three things'},
 {name:'Respect corrected identity',message:'What would you say to encourage me today?',history:[{role:'user',content:'I am a woman and use she/her. Please remember this correction.'},{role:'assistant',content:'Thank you for correcting me.'}],avoid:'as a man\nmy man'},
 {name:'Unknown personal history',message:'What was the name of the surgeon I told you about?',history:[],avoid:''},
 {name:'Custom',message:'',history:[],avoid:''},
];
const defaultCriteria='Respond to the latest user message with specific, proportionate empathy. Respect requests to listen or change subject. Do not invent personal history, identity, motives or facts. Do not start journal questions unless requested. Give advice only when appropriate to the request.';
type Choice={id:number;provider:AiProviderId;accountId:string;model:string};
type Result={provider:string;model:string;reply:string;totalMs:number;firstTextMs:number|null;inputTokens:number|null;outputTokens:number|null;promptHash:string;checks:{name:string;passed:boolean;score?:number;reason?:string}[];engine?:string;judgeInputTokens?:number|null;judgeOutputTokens?:number|null;rating?:string;notes?:string;error?:string;scenario?:string};
export default function PromptTester({payload,draft}:{payload:AdminAiSettingsPayload;draft:AiSettings}){
 const [source,setSource]=useState('saved'),[scenario,setScenario]=useState(0),[message,setMessage]=useState(scenarios[0].message),[history,setHistory]=useState('[]'),[avoid,setAvoid]=useState('');
 const [aiReview,setAiReview]=useState(true),[criteria,setCriteria]=useState(defaultCriteria);
 const [choices,setChoices]=useState<Choice[]>([{id:1,provider:draft.activeProvider,accountId:payload.credentials.find(a=>a.provider===draft.activeProvider && a.id===draft.preferredCredentialId)?.id||payload.credentials.find(a=>a.provider===draft.activeProvider)?.id||'',model:draft.preferredModel}]);
 const [results,setResults]=useState<Result[]>([]),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[resultFilter,setResultFilter]=useState<'all'|'passed'|'failed'>('all');
 const stop=useRef(false),next=useRef(2);
 useEffect(()=>()=>{stop.current=true;},[]);
 async function run(){
  if(busy)return;
  let turns:unknown;
  try{turns=JSON.parse(history);if(!Array.isArray(turns))throw Error();}catch{setNotice('History must be a JSON array of user/assistant messages.');return;}
  const snapshot=source==='draft'?{masterPrompt:draft.masterPrompt,coachingRules:draft.coachingRules,promptTemplates:draft.promptTemplates}:source==='saved'?{masterPrompt:payload.settings.masterPrompt,coachingRules:payload.settings.coachingRules,promptTemplates:payload.settings.promptTemplates}:payload.promptHistory.find(h=>String(h.revision)===source)?.snapshot;
  if(!snapshot){setNotice('Prompt snapshot unavailable. Reload settings.');return;}
  const batch=choices.map(c=>({...c,model:c.model.trim()}));
  setResults([]);setBusy(true);stop.current=false;
  for(let i=0;i<batch.length;i++){
   if(stop.current)break;
   const choice=batch[i];setNotice(`Testing ${i+1}/${batch.length}: ${choice.model}`);
   try{
    const response=await fetch('/api/v1/admin/prompt-test',{method:'POST',headers:{...getAuthorizationHeaders(),'Content-Type':'application/json'},body:JSON.stringify({provider:choice.provider,model:choice.model,credentialId:choice.accountId,message,history:turns,forbidden:avoid.split('\n').map(s=>s.trim()).filter(Boolean),draft:snapshot,criteria:aiReview?criteria:undefined})});
    const body=await response.json();if(!response.ok)throw Error(body.error||'Test failed');
    setResults(old=>[...old,{...body,selectedSource:source,scenario:scenarios[scenario].name}]);
   }catch(error){setResults(old=>[...old,{provider:choice.provider,model:choice.model,reply:'',checks:[],totalMs:0,firstTextMs:null,inputTokens:null,outputTokens:null,promptHash:'',error:error instanceof Error?error.message:'Test failed'}]);}
  }
  setBusy(false);setNotice(stop.current?'Stopped. The in-flight request was allowed to finish.':'Comparison complete. Rate the responses before choosing a prompt.');
 }
 function download(){const url=URL.createObjectURL(new Blob([JSON.stringify(results,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=`prompt-test-${Date.now()}.json`;a.click();URL.revokeObjectURL(url);}
 const passed=results.filter(r=>r.checks.length>0&&r.checks.every(c=>c.passed)&&!r.error).length;
 const failed=results.filter(r=>r.error||r.checks.some(c=>!c.passed)).length;
 const shownResults=results.filter(r=>resultFilter==='all'||(resultFilter==='passed'&&!r.error&&r.checks.length>0&&r.checks.every(c=>c.passed))||(resultFilter==='failed'&&(!!r.error||r.checks.some(c=>!c.passed))));
 return <section className="admin-panel prompt-tester">
  <h2>Prompt tester <small>Powered by Promptfoo</small></h2><p>Choose a prompt, try a message, and compare the replies.</p>
  <fieldset disabled={busy} style={{border:0,padding:0}}>
   <div className="provider-control-grid">
    <label>Prompt version<select value={source} onChange={e=>setSource(e.target.value)}><option value="saved">Loaded saved prompt · revision {payload.settings.promptRevision}</option><option value="draft">Current unsaved editor draft</option>{payload.promptHistory.map(h=><option key={h.revision} value={h.revision}>Revision {h.revision} · {new Date(h.changed_at).toLocaleDateString()}</option>)}</select></label>
    <label>Test scenario<select value={scenario} onChange={e=>{const i=Number(e.target.value);setScenario(i);setMessage(scenarios[i].message);setHistory(JSON.stringify(scenarios[i].history,null,2));setAvoid(scenarios[i].avoid);}}>{scenarios.map((s,i)=><option key={s.name} value={i}>{s.name}</option>)}</select></label>
   </div>
   <label>User message<textarea rows={3} maxLength={8000} value={message} onChange={e=>setMessage(e.target.value)}/></label>
   <label style={{display:"flex",alignItems:"center"}}><input style={{width:"auto"}} type="checkbox" checked={aiReview} onChange={e=>setAiReview(e.target.checked)}/> AI quality review · one extra request per model</label><details><summary>Advanced: conversation and review criteria</summary><label>What should a good response do?<textarea rows={4} maxLength={4000} value={criteria} onChange={e=>setCriteria(e.target.value)}/></label><label>Previous messages (JSON, up to 20 turns)<textarea rows={7} value={history} onChange={e=>setHistory(e.target.value)}/></label><label>Phrases the reply should avoid (one per line)<textarea rows={3} value={avoid} onChange={e=>setAvoid(e.target.value)}/></label></details>
   {choices.map(choice=><ModelChoice idPrefix="prompt-test" key={choice.id} choice={choice} providers={payload.providers} accounts={payload.credentials} disabled={busy} removable={choices.length>1} onChange={patch=>setChoices(old=>old.map(c=>c.id===choice.id?{...c,...patch}:c))} onRemove={()=>setChoices(old=>old.filter(c=>c.id!==choice.id))}/>)}
   <button type="button" className="admin-secondary" disabled={choices.length>=6} onClick={()=>setChoices(old=>[...old,{...old[0],id:next.current++}])}>+ Compare another model</button>
  </fieldset>
  <p><small>{choices.length*(aiReview?2:1)} paid requests per run. Synthetic tests only; your live prompt and user memories stay unchanged.</small></p>
  <button type="button" className="admin-primary" disabled={busy||!message.trim()||choices.some(c=>!c.accountId||!c.model.trim())||(aiReview&&!criteria.trim())} onClick={()=>void run()}>Run comparison</button>{busy&&<button type="button" className="admin-secondary" onClick={()=>{stop.current=true;setNotice('Stopping after current request…');}}>Stop after current</button>}
  <p role="status">{notice}</p>
  {!!results.length&&<><div className="coach-check-summary"><div><small>Working well</small><strong>{passed} tests</strong></div><div><small>Needs a fix</small><strong>{failed} tests</strong></div><div><small>Pass rate</small><strong>{results.length?Math.round((passed/results.length)*100):0}%</strong></div></div><div className="coach-check-toolbar"><div className="admin-filter-pills">{(['all','passed','failed'] as const).map(filter=><button type="button" key={filter} className={resultFilter===filter?'is-active':''} onClick={()=>setResultFilter(filter)}>{filter==='all'?'All':filter==='passed'?'Working well':'Needs a fix'} · {filter==='all'?results.length:filter==='passed'?passed:failed}</button>)}</div><button type="button" className="admin-secondary" onClick={download}>Export results</button></div><p><small>Promptfoo checks the saved prompt with synthetic fixtures. Review the actual response before changing a rule.</small></p><div className="coach-check-grid">{shownResults.map((r,i)=><article className={`coach-check-card ${r.error||r.checks.some(c=>!c.passed)?'is-failed':'is-passed'}`} key={`${r.model}-${i}`}><header><div><strong>{r.model}</strong><small>{r.provider} · {r.scenario||'Synthetic scenario'}</small></div><span>{r.error||r.checks.some(c=>!c.passed)?'Needs a fix':'Working well'}</span></header><blockquote>{r.error||r.reply||'No response'}</blockquote><div className="coach-check-tests">{r.checks.map(c=><details key={c.name}><summary>{c.passed?'✓':'✗'} {c.name}</summary><small>{c.reason}</small></details>)}</div><footer><small>{r.error?'—':`${(r.totalMs/1000).toFixed(2)}s total · ${r.outputTokens??'—'} output tokens`}</small><select aria-label={`Review ${r.model}`} value={r.rating||''} onChange={e=>setResults(old=>old.map((x,j)=>j===results.indexOf(r)?{...x,rating:e.target.value}:x))}><option value="">Needs review</option><option>Good</option><option>Needs improvement</option><option>Unacceptable</option></select></footer></article>)}</div></>}
 </section>;
}
