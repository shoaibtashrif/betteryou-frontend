'use client';

import { useEffect } from 'react';

/** Keep the application inside the visible area when a mobile keyboard opens. */
export default function KeyboardViewport() {
  useEffect(() => {
    const viewport = window.visualViewport;
    let frame = 0;
    let timers: ReturnType<typeof setTimeout>[] = [];
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        // Do not resize the application in response to accessibility pinch zoom.
        if (viewport && Math.abs(viewport.scale - 1) > 0.01) return;
        const focused = document.activeElement;
        const editing = focused instanceof HTMLElement && focused.matches('input:not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]), textarea, [contenteditable="true"]');
        const height = viewport?.height ?? window.innerHeight;
        // Safari can retain the keyboard's last visual viewport after dismissal.
        // Let dynamic viewport CSS own the layout whenever we are not editing.
        if (!editing || !viewport || window.innerHeight - height < 100) {
          document.documentElement.style.removeProperty('--visible-height');
          document.documentElement.style.removeProperty('--visible-top');
          return;
        }
        document.documentElement.style.setProperty('--visible-height', `${height}px`);
        document.documentElement.style.setProperty('--visible-top', `${viewport.offsetTop}px`);
        const rect = focused.getBoundingClientRect();
        const top = viewport?.offsetTop ?? 0;
        if (rect.bottom > top + height - 12 || rect.top < top + 12) {
          focused.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
        }
      });
    };
    const focus = () => {
      update();
      timers.forEach(clearTimeout);
      timers = [100, 350, 800].map(delay => setTimeout(update, delay));
    };
    update();
    viewport?.addEventListener('resize', update);
    viewport?.addEventListener('scroll', update);
    window.addEventListener('resize', update);
    window.addEventListener('pageshow', focus);
    window.addEventListener('orientationchange', focus);
    document.addEventListener('visibilitychange', focus);
    document.addEventListener('focusin', focus);
    document.addEventListener('focusout', focus);
    return () => {
      cancelAnimationFrame(frame);
      timers.forEach(clearTimeout);
      viewport?.removeEventListener('resize', update);
      viewport?.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      window.removeEventListener('pageshow', focus);
      window.removeEventListener('orientationchange', focus);
      document.removeEventListener('visibilitychange', focus);
      document.removeEventListener('focusin', focus);
      document.removeEventListener('focusout', focus);
      document.documentElement.style.removeProperty('--visible-height');
      document.documentElement.style.removeProperty('--visible-top');
    };
  }, []);
  return null;
}
