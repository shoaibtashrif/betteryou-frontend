'use client';

import { useEffect, useSyncExternalStore } from 'react';
const key = 'sergeant-theme';
const eventName = 'sergeant-theme-change';
let fallback: string | null = null;
function snapshot() {
  let saved = fallback;
  try { saved = localStorage.getItem(key) || fallback; } catch { /* Private storage may be unavailable. */ }
  return saved === 'dark' || saved === 'light' ? saved
    : window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}
function subscribe(callback: () => void) {
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  window.addEventListener(eventName, callback);
  window.addEventListener('storage', callback);
  media.addEventListener('change', callback);
  return () => {
    window.removeEventListener(eventName, callback);
    window.removeEventListener('storage', callback);
    media.removeEventListener('change', callback);
  };
}
function preference() {
  try { return localStorage.getItem(key) || fallback || 'system'; } catch { return fallback || 'system'; }
}
function choose(value: string) {
  fallback = value;
  try { localStorage.setItem(key, value); } catch { /* Keep session preference. */ }
  window.dispatchEvent(new Event(eventName));
}
export default function ThemeControl({ button = false, cards = false }: { button?: boolean; cards?: boolean }) {
  const theme = useSyncExternalStore(subscribe, snapshot, () => 'light');
  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  const selected = useSyncExternalStore(subscribe, preference, () => 'system');
  if (cards) return <div className="settings-choice-grid" role="group" aria-label="Theme mode">{(['light','dark','system'] as const).map(mode => <button type="button" key={mode} className="settings-choice-card" aria-pressed={selected===mode} onClick={()=>choose(mode)}><span className={`settings-theme-preview is-${mode}`} aria-hidden="true"><i/><b><em/><em/><em/><em/></b></span><span className="settings-choice-label"><i/>{mode==='system'?'System':mode==='dark'?'Dark':'Light'}</span><small>{mode==='system'?'Match your device':mode==='dark'?'A softer view at night':'Bright and clear'}</small></button>)}</div>;
  if (!button) return null;
  return <button type="button" className="theme-toggle" aria-pressed={theme === 'dark'}
    aria-label="Dark mode" title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
    onClick={() => {
      fallback = theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(key, fallback); } catch { /* Keep session preference. */ }
      window.dispatchEvent(new Event(eventName));
    }}><span aria-hidden="true">{theme === 'dark' ? '☀' : '☾'}</span><span className="theme-label">{theme === 'dark' ? ' Light mode' : ' Dark mode'}</span></button>;
}
