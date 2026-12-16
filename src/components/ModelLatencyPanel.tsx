"use client";
import { useEffect, useRef, useState } from "react";
import { getAuthorizationHeaders } from "@/lib/apiClient";
import type { AiProviderId, ProviderCredentialSummary } from "@/lib/types";

type Result = {
  model: string; provider: string; accountId: string; measuredAt: string;
  attempts: number; successes: number; avgFirstTextMs: number | null;
  avgTotalMs: number | null; truncated: number; failures: string[];
  avgInputTokens?: number | null; avgOutputTokens?: number | null;
};
type Choice = { id: number; provider: AiProviderId; accountId: string; model: string };
type Progress = { state: "waiting" | "running" | "done" | "failed"; error?: string; result?: Result };
type Provider = { id: AiProviderId; name: string };
const seconds = (n: number | null | undefined) => n == null || !Number.isFinite(n) ? "—" : `${(n / 1000).toFixed(2)} s`;
const key = (r: {provider:string;accountId:string;model:string}) => `${r.provider}/${r.accountId}/${r.model}`;
function failure(result: Result) {
  if (result.failures.some(f => f.includes("404"))) return "Model unavailable (404)";
  if (result.failures.some(f => f.includes("429"))) return "Provider limit reached";
  if (result.failures.some(f => f.includes("timeout"))) return "Provider timed out";
  return result.failures[0] || "No usable reply";
}

export function ModelChoice({choice, providers, accounts, disabled, removable, onChange, onRemove, idPrefix = 'compare'}: {
  choice: Choice; providers: Provider[]; accounts: ProviderCredentialSummary[]; idPrefix?:string;
  disabled:boolean; removable:boolean; onChange:(patch:Partial<Choice>)=>void; onRemove:()=>void;
}) {
  const [catalog, setCatalog] = useState<{models:string[];error:string;loading:boolean}>({models:[],error:"",loading:true});
  useEffect(() => {
    const controller = new AbortController();
    const query = choice.accountId ? `?credentialId=${encodeURIComponent(choice.accountId)}` : "";
    fetch(`/api/v1/admin/ai-providers/${choice.provider}/models${query}`, {headers:getAuthorizationHeaders(),signal:controller.signal})
      .then(async r => {const body=await r.json();if(!r.ok)throw new Error(body.error || "Model list unavailable");return body.models as string[];})
      .then(models => setCatalog({models,error:"",loading:false}))
      .catch(error => {if(!controller.signal.aborted)setCatalog({models:[],error:error.message,loading:false});});
    return () => controller.abort();
  }, [choice.provider,choice.accountId]);
  const change = (patch:Partial<Choice>) => {setCatalog({models:[],error:"",loading:true});onChange(patch);};
  return <div className="comparison-choice">
    <label>Provider<select value={choice.provider} disabled={disabled} onChange={e => {
      const provider=e.target.value as AiProviderId;
      change({provider,accountId:accounts.find(a=>a.provider===provider)?.id || "",model:""});
    }}>{providers.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
    <label>Account<select value={choice.accountId} disabled={disabled} onChange={e=>change({accountId:e.target.value,model:""})}>
      {!accounts.some(a=>a.provider===choice.provider) && <option value="">No configured account</option>}
      {accounts.filter(a=>a.provider===choice.provider).map(a=><option key={a.id} value={a.id}>{a.label}</option>)}
    </select></label>
    <label>Model<input list={`${idPrefix}-models-${choice.id}`} value={choice.model} disabled={disabled} onChange={e=>onChange({model:e.target.value})} placeholder={catalog.loading ? "Loading models…" : "Choose or search a model"}/>
      <datalist id={`${idPrefix}-models-${choice.id}`}>{catalog.models.map(m=><option value={m} key={m}/>)}</datalist>
      {catalog.error && <small role="status">List unavailable. Enter a model ID or check this account.</small>}
    </label>
    <button type="button" className="admin-secondary comparison-remove" aria-label="Remove comparison model" title="Remove model" disabled={disabled || !removable} onClick={onRemove}>×</button>
  </div>;
}

export default function ModelLatencyPanel({provider,accounts,currentModel,providers}: {
  provider:AiProviderId;accounts:ProviderCredentialSummary[];currentModel:string;providers:Provider[];
}) {
  const nextId=useRef(2), stop=useRef(false), mounted=useRef(true);
  const [choices,setChoices]=useState<Choice[]>([{id:1,provider,accountId:accounts.find(a=>a.provider===provider)?.id || "",model:currentModel}]);
  const [saved,setSaved]=useState<Result[]>([]);
  const [progress,setProgress]=useState<Record<number,Progress>>({});
  const [busy,setBusy]=useState(false),[notice,setNotice]=useState("");
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;stop.current=true;};},[]);
  const targets=JSON.stringify(accounts.map(a=>({provider:a.provider,accountId:a.id})));
  useEffect(()=>{
    const controller=new AbortController();
    const rows=JSON.parse(targets) as {provider:string;accountId:string}[];
    void Promise.allSettled(rows.map(async a=>{
      const r=await fetch(`/api/v1/admin/ai-providers/${a.provider}/latency?credentialId=${encodeURIComponent(a.accountId)}`,{headers:getAuthorizationHeaders(),signal:controller.signal});
      if(!r.ok)throw Error("Unable to load saved results");return (await r.json()).results as Result[];
    })).then(results=>{if(!controller.signal.aborted)setSaved(old=>{
      const merged=new Map<string,Result>();
      for(const r of [...results.flatMap(r=>r.status==='fulfilled'?r.value:[]),...old]) {
        const previous=merged.get(key(r));if(!previous || Date.parse(r.measuredAt)>Date.parse(previous.measuredAt))merged.set(key(r),r);
      }return [...merged.values()];
    });});
    return()=>controller.abort();
  },[targets]);
  const valid=choices.every(c=>c.accountId && c.model.trim()) && new Set(choices.map(c=>key({...c,model:c.model.trim()}))).size===choices.length;
  async function run() {
    if(busy || !valid)return;
    const batch=choices.map(c=>({...c,model:c.model.trim()}));
    stop.current=false;setBusy(true);setNotice("");
    setProgress(Object.fromEntries(batch.map(c=>[c.id,{state:"waiting"}])));
    let completed=0;
    for(const choice of batch) {
      if(stop.current || !mounted.current)break;
      setProgress(p=>({...p,[choice.id]:{state:"running"}}));
      setNotice(`Testing ${completed+1} of ${batch.length}: ${choice.model}`);
      try {
        const r=await fetch(`/api/v1/admin/ai-providers/${choice.provider}/latency`,{
          method:"POST",headers:{...getAuthorizationHeaders(),"Content-Type":"application/json"},
          body:JSON.stringify({model:choice.model,credentialId:choice.accountId}),
        });
        const body=await r.json();if(!r.ok)throw Error(body.error || "Test failed");
        const result=body as Result;
        if(mounted.current){setSaved(old=>[...old.filter(x=>key(x)!==key(result)),result]);setProgress(p=>({...p,[choice.id]:{state:"done",result}}));}
      } catch(error) {
        if(mounted.current)setProgress(p=>({...p,[choice.id]:{state:"failed",error:error instanceof Error?error.message:"Test failed"}}));
      }
      completed++;
    }
    if(mounted.current){setBusy(false);setNotice(stop.current?`Stopped after ${completed} of ${batch.length} models.`:`Comparison complete · ${completed} models tested.`);}
  }
  const selectedResults=choices.map(c=>progress[c.id]?.result || (!progress[c.id] ? saved.find(r=>key(r)===key(c)) : undefined));
  const successful=selectedResults.filter((r):r is Result=>!!r && r.successes===r.attempts && r.avgFirstTextMs!==null);
  const fastest=successful.length>1 ? [...successful].sort((a,b)=>a.avgFirstTextMs!-b.avgFirstTextMs!)[0] : undefined;
  const modelCell=(r:Result)=><><strong>{r.model}</strong><small>{providers.find(p=>p.id===r.provider)?.name || r.provider} · {accounts.find(a=>a.id===r.accountId && a.provider===r.provider)?.label || "Server account"}</small></>;
  return <section className="credential-manager comparison-panel" aria-label="Model speed comparison">
    <div className="credential-heading"><div><h3>Compare models</h3><p>Add models, then run one comparison.</p></div><span className="admin-badge">{choices.length} selected</span></div>
    <div className="comparison-body">
      {choices.map(choice=><ModelChoice key={choice.id} choice={choice} providers={providers} accounts={accounts} disabled={busy} removable={choices.length>1}
        onChange={patch=>{setChoices(old=>old.map(c=>c.id===choice.id?{...c,...patch}:c));setProgress(p=>{const next={...p};delete next[choice.id];return next;});}}
        onRemove={()=>setChoices(old=>old.filter(c=>c.id!==choice.id))}/>)}
      <div className="comparison-actions">
        <button type="button" className="admin-secondary" disabled={busy || choices.length>=8} onClick={()=>setChoices(old=>[...old,{id:nextId.current++,provider,accountId:accounts.find(a=>a.provider===provider)?.id || "",model:""}])}>＋ Compare model</button>
        <button type="button" className="admin-primary" disabled={busy || !valid} onClick={()=>void run()}>{busy?"Testing…":"Run comparison"}</button>
        {busy && <button type="button" className="admin-secondary" onClick={()=>{stop.current=true;setNotice("Stopping after the current model finishes…");}}>Stop after current</button>}
        <small>3 API requests per model · uses provider credits</small>
      </div>
      {!valid && choices.every(c=>c.model.trim() && c.accountId) && <p role="status">Choose different model/account combinations.</p>}
      {notice && <p role="status" aria-live="polite">{notice}</p>}
      <div className="comparison-table-wrap"><table className="admin-table comparison-table"><thead><tr><th>Model / account</th><th>First reply</th><th>Full reply</th><th>Reliability</th><th>Status</th></tr></thead>
        <tbody>{choices.map((c,index)=>{
          const p=progress[c.id],r=selectedResults[index];
          return <tr key={c.id}><td><strong>{c.model || "Select a model"}</strong><small>{providers.find(x=>x.id===c.provider)?.name || c.provider} · {accounts.find(a=>a.id===c.accountId)?.label || "Select account"}</small></td>
            <td>{seconds(r?.avgFirstTextMs)}{r && fastest && key(r)===key(fastest) && <span className="comparison-fastest">Fastest</span>}</td>
            <td>{seconds(r?.avgTotalMs)}</td><td>{r?`${r.successes}/${r.attempts} replies`:"—"}</td>
            <td>{r ? <><span className={`comparison-status ${r.successes===r.attempts?'is-good':'is-error'}`}>{r.successes===r.attempts?"Complete":r.successes?"Partial":failure(r)}</span><details><summary>Details</summary><p>{new Date(r.measuredAt).toLocaleString()}<br/>{r.avgInputTokens??"—"} input / {r.avgOutputTokens??"—"} output tokens<br/>{r.truncated} replies hit the token cap</p>{!!r.failures.length && <p>{[...new Set(r.failures)].join("; ")}</p>}</details></> : <span className={p?.state==='failed'?'comparison-status is-error':undefined}>{p?.error || (p?.state==='running'?"Testing…":p?.state==='waiting'?(busy?"Waiting":"Not run"):"Ready to test")}</span>}</td></tr>;
        })}</tbody></table></div>
      <details className="comparison-details"><summary>How this comparison works</summary><p>Each model gets three realistic scenarios with your saved prompts, 20 synthetic history messages, profile, planner and memory context. Models run one after another to avoid competing for account limits. Each request times out after 60 seconds.</p><p>First reply means the first complete displayable text segment. Times average successful replies only; check reliability too. Results expire after 24 hours or saved prompt/settings changes. Testing does not switch the active model.</p></details>
      {!!saved.length && <details className="comparison-details"><summary>Previous results ({saved.length})</summary><div className="comparison-table-wrap"><table className="admin-table comparison-table"><thead><tr><th>Model / account</th><th>First reply</th><th>Full reply</th><th>Reliability</th></tr></thead><tbody>{[...saved].sort((a,b)=>(a.avgFirstTextMs??Infinity)-(b.avgFirstTextMs??Infinity)).map(r=><tr key={key(r)}><td>{modelCell(r)}</td><td>{seconds(r.avgFirstTextMs)}</td><td>{seconds(r.avgTotalMs)}</td><td>{r.successes}/{r.attempts}{!r.successes && <small>{failure(r)}</small>}</td></tr>)}</tbody></table></div></details>}
    </div>
  </section>;
}
