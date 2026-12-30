'use client';

import { useCallback, useSyncExternalStore } from 'react';

const DRAFT_EVENT = 'betteryou-local-draft';
const memoryFallback = new Map<string, string>();

/** Subscribe to the browser store, including updates from another open tab. */
export function useLocalDraft(key: string, empty = ''): [string, (value: string | ((current:string)=>string)) => void] {
  const subscribe = useCallback((notify: () => void) => {
    const changed = (event: Event) => {
      if (event instanceof StorageEvent && event.key !== null && event.key !== key) return;
      notify();
    };
    window.addEventListener('storage', changed);
    window.addEventListener(DRAFT_EVENT, changed);
    return () => {
      window.removeEventListener('storage', changed);
      window.removeEventListener(DRAFT_EVENT, changed);
    };
  }, [key]);
  const read = useCallback(() => {
    if (memoryFallback.has(key)) return memoryFallback.get(key)!;
    try { return localStorage.getItem(key) ?? empty; } catch { return empty; }
  }, [key, empty]);
  const server = useCallback(() => empty, [empty]);
  const value = useSyncExternalStore(subscribe, read, server);
  const write = useCallback((value: string | ((current:string)=>string)) => {
    const next=typeof value === 'function' ? value(read()) : value;
    try { localStorage.setItem(key, next); memoryFallback.delete(key); }
    catch { memoryFallback.set(key, next); }
    window.dispatchEvent(new Event(DRAFT_EVENT));
  }, [key, read]);
  return [value, write];
}
