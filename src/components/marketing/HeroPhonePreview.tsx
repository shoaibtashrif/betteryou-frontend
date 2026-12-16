'use client';

export default function HeroPhonePreview() {
  return <iframe src="/demos/landing/index.html" title="BetterYou product animation" aria-hidden="true" tabIndex={-1} onLoad={event => {
    const page = event.currentTarget.closest('main');
    if (page) page.dataset.motionReady = 'true';
    event.currentTarget.contentWindow?.postMessage({ type: 'betteryou-hero-motion', restart: true, paused: page?.dataset.motionPaused === 'true' }, window.location.origin);
  }} />;
}
