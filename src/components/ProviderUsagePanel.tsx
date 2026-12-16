"use client";
import { useEffect, useState } from "react";
import { getAuthorizationHeaders } from "@/lib/apiClient";
import type { AiProviderId, ProviderCredentialSummary } from "@/lib/types";
type Window = {
  remaining: number | null;
  limit: number | null;
  resetAt: string | null;
  window: string;
};
type Usage = {
  month: string;
  monthlyBudget: number;
  monthlyUsdBudget?: number;
  estimatedMonthUsd?: number;
  models: {
    model: string;
    requests: string;
    errors: string;
    tokens: string;
    input_tokens: string;
    output_tokens: string;
    usage_reports: string;
  }[];
  snapshots: {
    model: string;
    observed_at: string;
    status: number;
    limits: { requests?: Window; tokens?: Window; retryAt?: string };
  }[];
  probeStatus?: string;
};
export default function ProviderUsagePanel({
  provider,
  accounts,
  model,
}: {
  provider: AiProviderId;
  accounts: ProviderCredentialSummary[];
  model: string;
}) {
  const filtered = accounts.filter((a) => a.provider === provider);
  const [selected, setSelected] = useState(filtered[0]?.id || "");
  const account = filtered.find((a) => a.id === selected) || filtered[0];
  return (
    <section
      className="credential-manager"
      aria-label="Account usage and limits"
    >
      <div className="credential-heading">
        <div>
          <h3>Usage by model</h3>
          <p>
            Tokens, requests and errors per model.
          </p>
        </div>
      </div>
      <div style={{ padding: 16 }}>
        <label>
          Account to inspect
          <select
            value={account?.id || ""}
            onChange={(e) => setSelected(e.target.value)}
          >
            {filtered.map((a) => (
              <option key={a.id} value={a.id}>
                {a.label}
              </option>
            ))}
          </select>
        </label>
        {account ? (
          <AccountUsage
            key={provider + account.id}
            provider={provider}
            account={account}
            model={model}
          />
        ) : (
          <p>Add an account to see its usage.</p>
        )}
      </div>
    </section>
  );
}
function AccountUsage({
  provider,
  account,
  model,
}: {
  provider: AiProviderId;
  account: ProviderCredentialSummary;
  model: string;
}) {
  const [data, setData] = useState<Usage | null>(null),
    [budget, setBudget] = useState(""),
    [usdBudget, setUsdBudget] = useState(""),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false),
    [now, setNow] = useState(() => Date.now());
  const base =
    "/api/v1/admin/ai-providers/" +
    provider +
    "/accounts/" +
    encodeURIComponent(account.id);
  useEffect(() => {
    let active = true;
    const load = () =>
      fetch(base + "/usage", { headers: getAuthorizationHeaders() })
        .then(async (r) => {
          if (!r.ok) throw Error("Unable to load usage");
          return r.json();
        })
        .then((v) => {
          if (active) {
            setData(v);
            setNow(Date.now());
          }
        })
        .catch((e) => {
          if (active) setNotice(e.message);
        });
    void load();
    const timer = setInterval(() => void load(), 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [base]);
  async function action(kind: "usage" | "budget" | "usage-probe") {
    setBusy(true);
    setNotice("");
    try {
      const r = await fetch(base + "/" + kind, {
        method: kind === "usage" ? "GET" : kind === "budget" ? "PUT" : "POST",
        headers: {
          ...getAuthorizationHeaders(),
          "Content-Type": "application/json",
        },
        ...(kind === "usage"
          ? {}
          : {
              body: JSON.stringify(
                kind === "budget"
                  ? {
                      monthlyTokens: budget.trim() !== "" ? Number(budget) : (data?.monthlyBudget || 0),
                      ...(usdBudget.trim() !== "" ? { monthlyUsd: Number(usdBudget) } : {}),
                    }
                  : { model },
              ),
            }),
      });
      const v = await r.json();
      if (!r.ok) throw Error(v.error || "Request failed");
      setData(v);
      setNow(Date.now());
      setNotice(
        v.probeStatus ||
          (kind === "budget"
            ? "Hard-stop budget saved. Requests will automatically block once reached."
            : "Recorded usage refreshed."),
      );
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Request failed");
    } finally {
      setBusy(false);
    }
  }
  const total = data?.models.reduce((n, r) => n + Number(r.tokens), 0) || 0;
  const missing =
    data?.models.reduce(
      (n, r) =>
        n +
        Math.max(
          0,
          Number(r.requests) - Number(r.errors) - Number(r.usage_reports),
        ),
      0,
    ) || 0;
  const consoleUrl =
    provider === "openai" ? "https://platform.openai.com/settings/organization/billing/overview" : provider === "anthropic" ? "https://platform.claude.com/settings/billing" : provider === "groq"
      ? "https://console.groq.com/settings/limits"
      : provider === "ollama"
        ? "https://ollama.com/settings"
        : provider === "nvidia"
          ? "https://build.nvidia.com/settings/api-keys"
          : null;
  const fmt = (n: number) => n.toLocaleString();
  const attempts=data?.models.reduce((n,r)=>n+Number(r.requests),0)||0;
  const errors=data?.models.reduce((n,r)=>n+Number(r.errors),0)||0;
  const snapshot=data?.snapshots.find(s=>s.model===model);
  const stale=!snapshot || now-Date.parse(snapshot.observed_at)>60000;
  return <>
    <div className="usage-toolbar">
      <button type="button" className="admin-secondary" disabled={busy} onClick={()=>void action("usage")}>↻ Refresh</button>
      <button type="button" className="admin-secondary" disabled={busy || !model} onClick={()=>void action("usage-probe")}>Check limits</button>
      {consoleUrl && <a href={consoleUrl} target="_blank" rel="noreferrer">Provider billing ↗</a>}
    </div>
    <p className="profile-hint">Provider credit balance: not reported by this model API. Graphs below show app usage and observed rate limits, not prepaid credits.</p>
    <small>Limit check uses 1 API request for {model || "the selected model"}.</small>
    {notice && <p role="status">{notice}</p>}
    {!data && !notice && <p role="status">Loading usage…</p>}
    {data && <>
      {snapshot && snapshot.status>=400 && <p role="alert" className="credit-warning">Last model request failed (HTTP {snapshot.status}). {snapshot.status===402?"Provider payment or credit limit reached.":snapshot.status===429?"Provider rate limit or quota reached. Check billing and limits.":"Check the API account and model settings."} Observed {new Date(snapshot.observed_at).toLocaleString()}.</p>}
<div className="comparison-table-wrap"><table className="admin-table comparison-table"><thead><tr><th>Model</th><th>Tokens</th><th>Requests</th><th>Errors</th></tr></thead><tbody>{data.models.map(r=><tr key={r.model}><td>{r.model}<small>{fmt(Number(r.input_tokens))} in / {fmt(Number(r.output_tokens))} out</small></td><td>{fmt(Number(r.tokens))}</td><td>{r.requests}</td><td>{r.errors}</td></tr>)}</tbody></table></div>{!data.models.length && <p>No requests recorded yet.</p>}

      <details className="comparison-details"><summary>Account limits &amp; budgets</summary>
      <div className="usage-metrics">
        <div className="usage-metric"><small>Reported tokens · {data.month} UTC</small><strong>{fmt(total)}</strong><small>From this app only</small>{data.monthlyBudget>0 && <progress className="visual-meter" max={data.monthlyBudget} value={Math.min(total,data.monthlyBudget)} aria-label="Monthly token budget used"/>}</div>
        <div className="usage-metric"><small>API attempts</small><strong>{fmt(attempts)}</strong><small>{fmt(errors)} failures</small></div>
        <div className="usage-metric"><small>Requests without errors</small><strong>{attempts ? `${Math.round(Math.max(0,attempts-errors)/attempts*100)}%` : "—"}</strong>{attempts>0 && <progress className="visual-meter" max={attempts} value={Math.max(0,attempts-errors)} aria-label="Requests without errors"/>}<small>{attempts ? `${fmt(Math.max(0,attempts-errors))} of ${fmt(attempts)} attempts` : "No requests yet"}</small></div>
      </div>
      {missing>0 && <p className="usage-warning" role="status">{fmt(missing)} requests have no token report; totals may be incomplete.</p>}
      {data.monthlyBudget>0 && total>=data.monthlyBudget*.8 && <p className="usage-warning" role="status">App budget: {fmt(Math.max(0,data.monthlyBudget-total))} tokens left. This is not provider credit.</p>}
      <div className="usage-limit-heading"><strong>Limits · {model || "No model selected"}</strong><span className="comparison-status">{snapshot ? `${stale?"Stale snapshot":"Observed"} · ${new Date(snapshot.observed_at).toLocaleTimeString()}` : "Not checked"}</span></div>
      <div className="usage-metrics usage-two">{(["requests","tokens"] as const).map(kind=>{
        const w=snapshot?.limits[kind];const expired=!!w?.resetAt && Date.parse(w.resetAt)<=now;
        const low=!stale && !expired && w?.remaining!=null && w.limit!=null && w.remaining<=w.limit*.1;
        return <div key={kind} className="usage-metric"><small>{kind==="requests"?"Requests · last observed":"Tokens · last observed"}</small><strong>{w?.remaining==null?"Not reported":fmt(w.remaining)}</strong>{low && <span className="comparison-status is-error">Low remaining limit</span>}<small>{w?`${w.limit==null?"Unknown limit":`of ${fmt(w.limit)}`} · ${w.window}`:"Provider has not supplied a limit"}</small>{w?.remaining!=null && w.limit!=null && w.limit>0 && <progress className={`visual-meter ${stale || expired ? "is-stale" : ""}`} max={w.limit} value={Math.max(0,Math.min(w.remaining,w.limit))} aria-label={`${kind} remaining in last observed snapshot`}/>} {w?.resetAt && <small>Reset: {new Date(w.resetAt).toLocaleTimeString()}{expired?" · recheck":""}</small>}</div>;
      })}</div>
      {snapshot?.limits.retryAt && <p className="usage-warning">Retry after {new Date(snapshot.limits.retryAt).toLocaleString()}</p>}
      <details className="comparison-details" open={(data.monthlyUsdBudget || 0) > 0}><summary>Monthly hard-stop budget{(data.monthlyUsdBudget || 0) > 0 ? ` · $${(data.estimatedMonthUsd || 0).toFixed(2)} / $${(data.monthlyUsdBudget || 0).toFixed(2)} USD` : data.monthlyBudget > 0 ? ` · ${fmt(Math.max(0, data.monthlyBudget - total))} tokens left` : " · not set"}</summary>
        <p>Hard-stop protection: once monthly spend or tokens reach this limit, requests to this account are automatically blocked until you raise the limit.</p>
        {(data.monthlyUsdBudget || 0) > 0 && <>
          <progress max={data.monthlyUsdBudget} value={Math.min(data.estimatedMonthUsd || 0, data.monthlyUsdBudget || 1)} aria-label="Monthly USD hard-stop budget used"/>
          <p className={(data.estimatedMonthUsd || 0) >= (data.monthlyUsdBudget || 0) ? "credit-warning" : (data.estimatedMonthUsd || 0) >= (data.monthlyUsdBudget || 0) * 0.8 ? "usage-warning" : ""}>
            ${(data.estimatedMonthUsd || 0).toFixed(2)} / ${(data.monthlyUsdBudget || 0).toFixed(2)} USD spent this month
            {(data.estimatedMonthUsd || 0) >= (data.monthlyUsdBudget || 0) ? " · HARD STOP ACTIVE (requests blocked)" : ""}
          </p>
        </>}
        {data.monthlyBudget>0 && <><progress max={data.monthlyBudget} value={Math.min(total,data.monthlyBudget)} aria-label="Monthly app token budget used"/><p className={total>=data.monthlyBudget?"credit-warning":total>=data.monthlyBudget*.8?"usage-warning":""}>{fmt(total)} / {fmt(data.monthlyBudget)} tokens{total>=data.monthlyBudget?" · HARD STOP ACTIVE (requests blocked)":total>=data.monthlyBudget*.8?" · budget nearly used":""}</p></>}
        <div className="usage-budget" style={{ flexWrap: 'wrap' }}>
          <label>Monthly USD limit ($)<input type="number" min="0" max="1000000" step="0.5" placeholder={String(data.monthlyUsdBudget || 0)} value={usdBudget} onChange={e=>setUsdBudget(e.target.value)}/><small>e.g. 5 = hard stop at $5/mo (0 disables).</small></label>
          <label>Monthly tokens<input type="number" min="0" max="1000000000000" step="1" placeholder={String(data.monthlyBudget)} value={budget} onChange={e=>setBudget(e.target.value)}/><small>0 disables token cap.</small></label>
          <button type="button" className="admin-secondary" disabled={busy || (budget.trim()==="" && usdBudget.trim()==="")} onClick={()=>void action("budget")}>Save hard-stop budget</button>
        </div>
      </details>
      </details>
      <details className="comparison-details"><summary>About these numbers & other model limits</summary>
        <p>Totals cover this app’s chat, voice replies, memory and tests since tracking started. External account usage is excluded. Provider limits are snapshots, not a live credit balance.</p>
        <p>{provider==="groq"?"Groq organization quotas can be shared across keys. Changing a key in the same organization may not increase the allowance.":provider==="ollama"?"Self-hosted Ollama depends on hardware capacity. Cloud allowances appear only if the provider reports them.":"Limits are available only when returned by the provider."}</p>
        {data.snapshots.map(s=><div key={s.model}><strong>{s.model}</strong><p>{new Date(s.observed_at).toLocaleString()} · HTTP {s.status || "network failure"}</p>{(["requests","tokens"] as const).map(kind=>{const w=s.limits[kind];return w?<p key={kind}>{kind}: {w.remaining==null?"unknown":fmt(w.remaining)} / {w.limit==null?"unknown":fmt(w.limit)} · {w.window}{w.resetAt?` · reset ${new Date(w.resetAt).toLocaleString()}`:""}</p>:null;})}</div>)}
      </details>
    </>}
  </>;
}
