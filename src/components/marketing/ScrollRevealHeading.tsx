'use client';

import { useEffect, useRef, useState } from 'react';
import styles from '@/app/landing.module.css';

export default function ScrollRevealHeading() {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const heading = headingRef.current;
    if (!heading) return;
    const scrollContainer = heading.closest('main');

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setVisible(true);
        observer.disconnect();
      },
      { root: scrollContainer, threshold: 0.25, rootMargin: '0px 0px -5%' },
    );

    observer.observe(heading);
    return () => observer.disconnect();
  }, []);

  return (
    <h2
      ref={headingRef}
      className={`${styles.transformTitle} ${visible ? styles.transformTitleVisible : ''}`}
    >
      <span>Ready To</span>{' '}
      <em>Transform Your Life?</em>
    </h2>
  );
}
