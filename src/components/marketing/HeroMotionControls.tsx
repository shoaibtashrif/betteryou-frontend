'use client';

import { useState } from 'react';
import styles from '@/app/landing.module.css';

export default function HeroMotionControls() {
  const [paused, setPaused] = useState(false);
  return <button type="button" className={styles.motionControl} aria-pressed={paused} onClick={(event) => {
    const next = !paused;
    const page = event.currentTarget.closest('main');
    if (page) {
      page.dataset.motionPaused = String(next);
      page.querySelectorAll('iframe').forEach(frame => frame.contentWindow?.postMessage({ type: 'betteryou-hero-motion', paused: next }, window.location.origin));
    }
    setPaused(next);
  }}>{paused ? 'Play animation' : 'Pause animation'}</button>;
}
