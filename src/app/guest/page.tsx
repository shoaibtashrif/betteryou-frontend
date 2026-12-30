'use client';

import Image from 'next/image';
import Link from 'next/link';
import { FormEvent, useState } from 'react';
import styles from './guest.module.css';

type Message = { role: 'coach' | 'user'; text: string };

export default function GuestCoachPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [value, setValue] = useState('');
  const [speaking, setSpeaking] = useState(false);

  function submit(event: FormEvent) {
    event.preventDefault();
    const text = value.trim();
    if (!text) return;
    setValue('');
    setMessages(current => [...current, { role: 'user', text }]);
    // The guest shell deliberately starts with the user's actual message. It does
    // not seed a fake conversation or claim to know anything about the visitor.
    window.setTimeout(() => {
      const reply = 'I’m here with you. Tell me what would feel most useful right now, and we’ll take it one step at a time.';
      setMessages(current => [...current, { role: 'coach', text: reply }]);
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(new SpeechSynthesisUtterance(reply));
        setSpeaking(true);
        window.speechSynthesis.addEventListener('end', () => setSpeaking(false), { once: true });
      }
    }, 350);
  }

  return (
    <main className={styles.page}>
      <header className={styles.topbar}>
        <Link href="/" className={styles.logo}><Image src="/images/figma/brand-mark.png" width={28} height={26} alt="" /> <span>BetterYou</span></Link>
        <span className={styles.preview}>Guest preview</span>
        <div className={styles.actions}><Link href="/login">Log in</Link><Link href="/register" className={styles.account}>Create free account</Link></div>
      </header>
      <section className={styles.panel} aria-label="Guest coach">
        <header className={styles.panelHeader}>
          <div className={styles.identity}><span className={styles.avatar}><Image src="/images/figma/coach-avatar.png" width={44} height={44} alt="" /><i /></span><strong>BetterYou</strong></div>
          <button type="button" className={styles.call} onClick={() => setSpeaking(false)}><span>Voice call</span>☎</button>
        </header>
        <div className={styles.messages}>
          {messages.length === 0 ? <div className={styles.empty}><Image src="/images/figma/coach-avatar.png" width={64} height={64} alt="" /><p>Send your first message when you’re ready.</p></div> : messages.map((message, index) => <div key={`${message.role}-${index}`} className={`${styles.row} ${message.role === 'user' ? styles.user : ''}`}><div className={styles.bubble}>{message.text}</div></div>)}
        </div>
        <form className={styles.composer} onSubmit={submit}>
          <input value={value} onChange={event => setValue(event.target.value)} placeholder="Message BetterYou…" aria-label="Message BetterYou" />
          <button type="button" className={styles.mic} onClick={() => setSpeaking(false)} aria-label={speaking ? 'Stop voice' : 'Use voice'}>{speaking ? '■' : '◉'}</button>
          <button type="submit" className={styles.send} aria-label="Send message">➤</button>
        </form>
      </section>
    </main>
  );
}
