// The opening's moving scene: a silent loop laid over the still once the page has loaded, so the still is always the
// first picture. It stays off where the visitor asks for less motion or less data, or the connection is slow, and it
// rests while it is out of sight, while the player is open and while the visitor holds it.
const PHONE = matchMedia('(max-width: 699px), (max-aspect-ratio: 5/4)');   // the same test picks the still
const REST = '(prefers-reduced-motion: reduce)';
type Connection = { saveData?: boolean; effectiveType?: string };

let held = false;     // the visitor's own pause, for this visit
let inSight = true;

function run() {
  const video = document.querySelector<HTMLVideoElement>('video.moving');
  if (!video?.src) return;
  if (held || !inSight || matchMedia(REST).matches || document.querySelector('dialog[open]')) video.pause();
  else video.play().catch(() => {});   // refused (a phone's battery saver, say): the still stays
}

/** Loads the scene that fits the still on the screen. It shows only once it plays. */
function load() {
  const video = document.querySelector<HTMLVideoElement>('video.moving');
  if (!video) return;
  video.classList.remove('on');
  video.src = PHONE.matches ? video.dataset.phone! : video.dataset.wide!;
  run();
}
PHONE.addEventListener('change', () => {   // a phone turned on its side
  if (document.querySelector<HTMLVideoElement>('video.moving')?.src) load();
});

function set() {
  const video = document.querySelector<HTMLVideoElement>('video.moving');
  const button = document.querySelector<HTMLButtonElement>('button[data-hold]');
  const { saveData, effectiveType } = (navigator as { connection?: Connection }).connection ?? {};
  if (!video || !button || matchMedia(REST).matches || saveData || /2g|3g/.test(effectiveType ?? '')) return;
  video.addEventListener('playing', () => {
    video.classList.add('on');
    button.hidden = false;
  });
  button.setAttribute('aria-pressed', String(held));
  button.addEventListener('click', () => {
    held = !held;
    button.setAttribute('aria-pressed', String(held));
    run();
  });
  new IntersectionObserver(([entry]) => {
    inSight = entry.isIntersecting;
    run();
  }).observe(video);
  document.querySelector('dialog.viewer')?.addEventListener('close', run);
  load();
}

document.addEventListener('astro:page-load', () => {
  if (document.readyState === 'complete') set();
  else addEventListener('load', set, { once: true });
});
