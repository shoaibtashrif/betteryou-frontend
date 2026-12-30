'use client';

import Image from 'next/image';
import { useEffect, useRef } from 'react';
import FullscreenCall from './FullscreenCall';

export default function IncomingCallStage({ title, dueAt, busy, error, onAnswer, onDecline, onMessage }: {
  title: string; dueAt: string; busy: boolean; error: string;
  onAnswer: () => void; onDecline: () => void; onMessage: () => void;
}) {
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    stage.current?.focus();
    return () => previous?.focus();
  }, []);
  return <FullscreenCall label="Incoming call"><div ref={stage} className="v3-incoming-call" aria-labelledby="incoming-call-title" tabIndex={-1} onKeyDown={(event) => {
    if (event.key !== 'Tab') return;
    const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'));
    const first = buttons[0]; const last = buttons[buttons.length - 1];
    if (!first) { event.preventDefault(); return; }
    if (event.shiftKey && (document.activeElement === first || document.activeElement === stage.current)) { event.preventDefault(); last.focus(); }
    if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }}>
    <div className="v3-incoming-label">Incoming call <time dateTime={dueAt}>{new Date(dueAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</time></div>
    <div className="v3-incoming-center">
      <Image src="/images/figma/coach-avatar.png" width={200} height={200} alt="Your BetterYou coach" priority />
      <h2 id="incoming-call-title">BetterYou is calling</h2>
      <p>Calling you · {title}</p>
    </div>
    <div className="v3-incoming-actions">
      <button type="button" disabled={busy} onClick={onDecline}><span className="v3-incoming-action-icon" aria-hidden="true"><PhoneIcon ended /></span>Decline</button>
      <button type="button" disabled={busy} onClick={onAnswer}><span className="v3-incoming-action-icon v3-incoming-accept" aria-hidden="true"><PhoneIcon /></span>Accept</button>
      <button type="button" disabled={busy} onClick={onMessage}><span className="v3-incoming-action-icon" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" /></svg></span>Message</button>
    </div>
    {error && <p className="auth-error" role="alert">{error}</p>}
  </div></FullscreenCall>;
}
function PhoneIcon({ ended = false }: { ended?: boolean }) {
  return <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={ended ? { transform: 'rotate(135deg)' } : undefined}><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.1-8.7A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2.1Z" /></svg>;
}
