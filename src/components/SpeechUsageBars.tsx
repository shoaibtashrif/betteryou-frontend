'use client';

export default function SpeechUsageBars({title, bars, unit = 'credits'}: {
  title: string;
  bars: {label: string; value: number; color?: string}[];
  unit?: string;
}) {
  const max = Math.max(1, ...bars.map(bar => bar.value));
  return <section className="usage-chart-card" aria-label={title}>
    <h4>{title}</h4>
    <div className="usage-bars" role="list">
      {bars.map(bar => <div className="usage-bar-column" role="listitem" key={bar.label}
        style={{cursor: 'default'}} aria-label={`${bar.label}: ${bar.value.toLocaleString()} ${unit}`}>
        <span className="usage-bar-value">{bar.value.toLocaleString()}</span>
        <span className="usage-bar-space"><span className="usage-bar-stack" style={{
          height: `${bar.value / max * 100}%`, background: bar.color || 'var(--color-accent)',
        }} /></span>
        <span>{bar.label}</span>
      </div>)}
    </div>
    {!bars.length && <p className="profile-hint">No usage data reported yet.</p>}
  </section>;
}
