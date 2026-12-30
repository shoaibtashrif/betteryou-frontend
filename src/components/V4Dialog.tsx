'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';

/** Native dialog handles focus trapping, Escape, inert background and focus return. */
export default function V4Dialog({ title, children, onClose, wide = false }: { title: string; children: ReactNode; onClose: () => void; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    const previous = document.activeElement as HTMLElement | null;
    dialog?.showModal();
    return () => { dialog?.close(); previous?.focus(); };
  }, []);
  return <dialog ref={ref} className={`v4-dialog${wide ? ' is-wide' : ''}`} aria-labelledby={titleId} onCancel={onClose} onClick={event => { if (event.target === ref.current) { const rect = ref.current.getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) onClose(); } }}>
    <header><h2 id={titleId}>{title}</h2><button type="button" className="v3-icon-btn-sm" onClick={onClose} aria-label="Close dialog">×</button></header>
    {children}
  </dialog>;
}
