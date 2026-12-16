'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAppContext } from '@/context/AppContext';

interface SearchResultItem {
  id: string;
  section: 'CHATS' | 'PLANNER & HABITS';
  icon: string;
  title: string;
  subtitle: string;
  action: () => void;
}

export default function V3CommandSearch() {
  const router = useRouter();
  const { state, chatConversations, selectConversation } = useAppContext();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((prev) => !prev);
        setQuery('');
        setSelectedIdx(0);
      } else if (e.key === 'Escape' && open) {
        setOpen(false);
      }
    };
    const onCustomOpen = () => {
      setOpen(true);
      setQuery('');
      setSelectedIdx(0);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('v3-open-search', onCustomOpen);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('v3-open-search', onCustomOpen);
    };
  }, [open]);

  const results = useMemo<SearchResultItem[]>(() => {
    const q = query.trim().toLowerCase();
    const items: SearchResultItem[] = [];

    for (const conv of chatConversations) {
      const title = conv.title || 'Coach chat';
      const preview = conv.preview || '';
      const haystack = `${title} ${preview}`.toLowerCase();
      if (!q || haystack.includes(q)) {
        items.push({
          id: `chat-${conv.id}`,
          section: 'CHATS',
          icon: '💬',
          title,
          subtitle: preview ? preview.slice(0, 72) : 'Open conversation',
          action: () => {
            void selectConversation(conv.id);
            router.push('/coach');
          },
        });
      }
    }

    for (const goal of state.goals) {
      if (!q || goal.name.toLowerCase().includes(q)) {
        items.push({
          id: `habit-${goal.id}`,
          section: 'PLANNER & HABITS',
          icon: '📈',
          title: goal.name,
          subtitle: 'Habit Tracker',
          action: () => router.push('/tracker'),
        });
      }
    }

    for (const [date, day] of Object.entries(state.plannerDays)) {
      for (const p of day.priorities || []) {
        if (!q || p.text.toLowerCase().includes(q)) {
          items.push({
            id: `prio-${date}-${p.id}`,
            section: 'PLANNER & HABITS',
            icon: '📅',
            title: p.text,
            subtitle: `Priority · ${date}`,
            action: () => router.push('/planner'),
          });
        }
      }
      for (const s of day.schedule || []) {
        if (!q || s.title.toLowerCase().includes(q)) {
          items.push({
            id: `sched-${date}-${s.id}`,
            section: 'PLANNER & HABITS',
            icon: '🕒',
            title: s.title,
            subtitle: `${s.time} · ${date}`,
            action: () => router.push('/planner'),
          });
        }
      }
    }

    return items.slice(0, 12);
  }, [query, chatConversations, state.goals, state.plannerDays, selectConversation, router]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query]);

  if (!open) return null;

  const chats = results.filter((r) => r.section === 'CHATS');
  const plannerHabits = results.filter((r) => r.section === 'PLANNER & HABITS');

  const handleKeyNav = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIdx((i) => (results.length ? (i + 1) % results.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIdx((i) => (results.length ? (i - 1 + results.length) % results.length : 0));
    } else if (e.key === 'Enter' && results[selectedIdx]) {
      e.preventDefault();
      results[selectedIdx].action();
      setOpen(false);
    }
  };

  return (
    <div className="v3-cmdk-backdrop" role="dialog" aria-modal="true" aria-label="Search BetterYou" onClick={() => setOpen(false)}>
      <div className="v3-cmdk-modal" onClick={(e) => e.stopPropagation()} onKeyDown={handleKeyNav}>
        <div className="v3-cmdk-input-row">
          <span aria-hidden="true" style={{ opacity: 0.6 }}>🔍</span>
          <input
            type="search"
            className="v3-cmdk-input"
            placeholder="Search chats, tasks, habits…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
          />
          <button type="button" className="v3-cmdk-esc" onClick={() => setOpen(false)}>
            ESC
          </button>
        </div>

        <div className="v3-cmdk-results">
          {results.length === 0 ? (
            <p className="v3-cmdk-empty">No matching chats, priorities, or habits found.</p>
          ) : (
            <>
              {chats.length > 0 && (
                <div>
                  <div className="v3-cmdk-group-label">CHATS</div>
                  {chats.map((item) => {
                    const idx = results.indexOf(item);
                    const active = idx === selectedIdx;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className={`v3-cmdk-row${active ? ' is-active' : ''}`}
                        onMouseEnter={() => setSelectedIdx(idx)}
                        onClick={() => {
                          item.action();
                          setOpen(false);
                        }}
                      >
                        <span className="v3-cmdk-icon">{item.icon}</span>
                        <span className="v3-cmdk-copy">
                          <strong>{item.title}</strong>
                          <small>{item.subtitle}</small>
                        </span>
                        {active && <span className="v3-cmdk-open-hint">Open ↵</span>}
                      </button>
                    );
                  })}
                </div>
              )}

              {plannerHabits.length > 0 && (
                <div>
                  <div className="v3-cmdk-group-label">PLANNER &amp; HABITS</div>
                  {plannerHabits.map((item) => {
                    const idx = results.indexOf(item);
                    const active = idx === selectedIdx;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className={`v3-cmdk-row${active ? ' is-active' : ''}`}
                        onMouseEnter={() => setSelectedIdx(idx)}
                        onClick={() => {
                          item.action();
                          setOpen(false);
                        }}
                      >
                        <span className="v3-cmdk-icon">{item.icon}</span>
                        <span className="v3-cmdk-copy">
                          <strong>{item.title}</strong>
                          <small>{item.subtitle}</small>
                        </span>
                        {active && <span className="v3-cmdk-open-hint">Open ↵</span>}
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>

        <div className="v3-cmdk-footer">
          <div style={{ display: 'flex', gap: 14 }}>
            <span>↑↓ Navigate</span>
            <span>↵ Open</span>
            <span>ESC Close</span>
          </div>
          <span>{results.length} results</span>
        </div>
      </div>
    </div>
  );
}
