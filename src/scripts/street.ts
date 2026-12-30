// Kaya Pala Street on a laptop, where the page's scroll moves it (src/styles/street.css). Two jobs CSS can't do: bring
// the place (or the trailer at the street's start) that keyboard focus lands on into view, and move the street in a
// browser without scroll timelines. And one for the scene below it: hand the draft-to-finished slider's value to the
// stylesheet.
const PINNED = '(min-width:900px) and (min-height:520px) and (prefers-reduced-motion:no-preference)';

/** The street and how far it travels: the page scrolls as far down as the street moves along. */
function street() {
  const el = document.querySelector<HTMLElement>('.street');
  return el && matchMedia(PINNED).matches ? { el, travel: el.offsetHeight - innerHeight, top: el.getBoundingClientRect().top } : null;
}

document.addEventListener('focusin', event => {
  const place = event.target instanceof Element && event.target.matches(':focus-visible') ? event.target.closest<HTMLElement>('.place, .gate') : null;
  const track = place?.closest<HTMLElement>('.track');
  const s = place && street();
  if (!place || !track || !s) return;
  const at = place.getBoundingClientRect();
  const seen = s.top <= 0 && s.top >= -s.travel && at.left >= 0 && at.right <= innerWidth;
  if (seen) return;   // already in view, as when the player closes: the street stays where it is
  const along = at.left - track.getBoundingClientRect().left + at.width / 2 - innerWidth / 2;
  const top = scrollY + s.top + Math.min(Math.max(along, 0), s.travel);
  requestAnimationFrame(() => scrollTo({ top, behavior: 'instant' }));   // after the browser's own scroll to the focus
});

if (!CSS.supports('animation-timeline: view()')) {
  const move = () => {
    const s = street();
    if (s && s.travel > 0) s.el.style.setProperty('--p', String(Math.min(Math.max(-s.top / s.travel, 0), 1)));
  };
  document.addEventListener('scroll', move, { passive: true });
  addEventListener('resize', move);
  document.addEventListener('astro:page-load', move);
}

const compare = (input: HTMLInputElement) => input.parentElement!.style.setProperty('--cut', `${input.value}%`);
document.addEventListener('input', event => {
  if (event.target instanceof HTMLInputElement && event.target.matches('[data-compare]')) compare(event.target);
});
document.addEventListener('astro:page-load', () => {   // the browser may restore the slider where the visitor left it
  const input = document.querySelector<HTMLInputElement>('[data-compare]');
  if (input) compare(input);
});
