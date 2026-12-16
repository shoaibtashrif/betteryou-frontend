// Isolated decorative preview: no API calls, account data, or interactive app controls.
const phone = document.querySelector('.phone');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
let manuallyPaused = false;
function resize() { phone.style.transform = `scale(${window.innerWidth / 271.43})`; }
function update() {
  document.documentElement.dataset.playing = String(!manuallyPaused && !reduced.matches);
  if (reduced.matches) document.getAnimations().forEach(animation => { animation.currentTime = 8000; });
}
window.addEventListener('resize', resize);
reduced.addEventListener('change', update);
window.addEventListener('message', event => {
  if (event.source !== window.parent || event.origin !== window.location.origin || event.data?.type !== 'betteryou-hero-motion') return;
  manuallyPaused = Boolean(event.data.paused);
  if (event.data.restart) document.getAnimations().forEach(animation => { animation.currentTime = 0; });
  update();
});
resize();
if (reduced.matches) update();
