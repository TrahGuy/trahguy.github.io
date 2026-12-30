// The walk past the growth: a footprint is pressed into the path as it rises above the lower part of the screen, and the
// count beside "Skip to the episodes" climbs with it; scrolling back lifts them again. The page comes with every print
// and the whole count, so nothing is missing without this script, or for a visitor who asked for less motion.
document.addEventListener('astro:page-load', () => {
  const walk = document.querySelector('.growth');
  const count = walk?.querySelector<HTMLElement>('[data-count]');
  if (!walk || !count || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const each = Number(count.dataset.count);
  const pressed = walk.getElementsByClassName('print on');
  walk.classList.add('walking');
  // The upper margin reaches far above the screen, so a print stays pressed once the page has scrolled past it. A print
  // that waits is drawn larger, so its edges move as it is pressed, but its middle does not: that is what has to cross the
  // line. Just under and just over half, it stays as it is, so no print wavers where the page happens to stop.
  const watch = new IntersectionObserver(entries => {
    for (const { target, intersectionRatio: above } of entries) if (above < 0.45 || above > 0.55) target.classList.toggle('on', above > 0.5);
    count.textContent = (pressed.length * each).toLocaleString('en-US');
  }, { rootMargin: '1000000px 0px -24% 0px', threshold: [0.45, 0.55] });
  for (const print of walk.querySelectorAll('.print')) watch.observe(print);
});
