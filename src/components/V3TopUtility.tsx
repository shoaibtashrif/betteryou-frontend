'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useAppContext } from '@/context/AppContext';

export default function V3TopUtility() {
  const { state, authUser } = useAppContext();
  const [open, setOpen] = useState(false);
  const popRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (popRef.current && !popRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  const displayName = state.profile.name || authUser?.name || 'User';
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase() || 'U';

  return (
    <div className="v3-top-utility" ref={popRef}>
      <button
        type="button"
        className="v3-util-circle"
        aria-label="Notifications"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        <span className="v3-util-dot" aria-hidden="true" />
      </button>

      {open && (
        <div className="v3-notif-popover" role="dialog" aria-label="Notifications">
          <div className="v3-notif-head">
            <strong>Notifications</strong>
            <span>All caught up</span>
          </div>
          <div className="v3-notif-body">
            <div className="v3-notif-item">
              <span className="v3-notif-bullet" />
              <div>
                <strong>Daily check-in ready</strong>
                <small>Review your Top 3 priorities and habits for today.</small>
              </div>
            </div>
          </div>
        </div>
      )}

      <Link href="/profile" className="v3-util-avatar" title={displayName} aria-label={`Profile: ${displayName}`}>
        {initials}
      </Link>
    </div>
  );
}

