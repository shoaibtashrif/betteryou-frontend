'use client';

import { useEffect, useState } from 'react';
import styles from '@/app/landing.module.css';

export default function StoreButtons() {
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(''), 2600);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  const comingSoon = (store: string) => setNotice(`${store} app coming soon. The web coach is ready now.`);

  return (
    <>
      <div className={styles.storeButtons}>
        <button type="button" onClick={() => comingSoon('iOS')} aria-label="iOS app, coming soon">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16.8 12.8c0-2.3 1.9-3.4 2-3.5-1.1-1.6-2.8-1.8-3.4-1.8-1.5-.1-2.8.8-3.5.8-.7 0-1.8-.8-3-.8-1.5 0-3 .9-3.8 2.3-1.6 2.8-.4 6.9 1.1 9.2.8 1.1 1.7 2.4 2.9 2.3 1.2 0 1.6-.7 3.1-.7 1.4 0 1.9.7 3.1.7 1.3 0 2.1-1.2 2.8-2.3.9-1.3 1.2-2.5 1.2-2.5-.1 0-2.5-1-2.5-3.7ZM14.5 6c.6-.8 1.1-1.9 1-3-.9 0-2.1.6-2.8 1.4-.6.7-1.1 1.8-1 2.9 1 .1 2.1-.5 2.8-1.3Z" /></svg>
          <span><small>Download on the</small><strong>App Store</strong></span>
        </button>
        <button type="button" onClick={() => comingSoon('Android')} aria-label="Android app, coming soon">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.8 2.7 13.9 12 3.8 21.3a2 2 0 0 1-.3-1V3.7c0-.4.1-.7.3-1ZM15.2 13.2l2.7 2.5-11.8 6.7 9.1-9.2ZM19.5 9.4c.7.4 1 1 1 1.6s-.3 1.2-1 1.6l-2.3 1.3-2.9-2.7 2.9-2.7 2.3.9ZM6.1 1.6l11.8 6.7-2.7 2.5-9.1-9.2Z" /></svg>
          <span><small>GET IT ON</small><strong>Google Play</strong></span>
        </button>
      </div>
      <div className={`${styles.storeToast} ${notice ? styles.storeToastVisible : ''}`} role="status" aria-live="polite">
        <span>✦</span>{notice}
      </div>
    </>
  );
}
