'use client';
import {useEffect,useRef,type ReactNode} from 'react';

/** Top-layer dialog covers the app shell without unmounting the conversation. */
export default function FullscreenCall({children,label}:{children:ReactNode;label:string}) {
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{const dialog=ref.current;const previous=document.activeElement as HTMLElement|null;dialog?.showModal();return()=>{dialog?.close();previous?.focus();};},[]);
  return <dialog ref={ref} className="v4-fullscreen-call" aria-label={label} onCancel={event=>event.preventDefault()}>{children}</dialog>;
}
