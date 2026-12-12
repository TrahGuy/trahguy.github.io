// The site's one script. It runs once per visit: ClientRouter switches pages without a reload, so the script stays
// loaded, and its page-by-page work runs on astro:page-load, which fires for the first page and after every switch.
// It runs START, the play buttons of the trailer and the bonus level's clips (one video plays at a time), the slide
// back to the menu, and the sounds with their mute button. Without it, START is a plain link to #menu, the reel and
// the clips play from their own controls, every page switch is a normal page load, and the site is silent.

import { CUE_FILE, CUES, hoverAllowed, parseCue, readMuted, writeMuted, type Cue } from './sound-core';

const motionOff = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Scrolls the page to `top` over `ms` with an ease-out, or at once when motion is turned off. */
function glideTo(top: number, ms: number): Promise<void> {
  if (motionOff()) {
    scrollTo({ top, behavior: 'instant' });
    return Promise.resolve();
  }
  const from = scrollY;
  const start = performance.now();
  return new Promise(done => {
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / ms);
      scrollTo({ top: from + (top - from) * (1 - (1 - t) ** 3), behavior: 'instant' });   // ease-out cubic
      if (t < 1) requestAnimationFrame(step);
      else done();
    };
    requestAnimationFrame(step);
  });
}

// START: instead of the jump to #menu, a 400 ms glide, then focus on the menu's heading. It listens in the capture
// phase, so it runs before the router's click handler, which leaves alone a click whose default is already prevented.
// A click with a modifier key (a new tab, say) is left to the browser.
document.addEventListener('click', event => {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const start = event.target instanceof Element ? event.target.closest('a[data-start]') : null;
  const menu = document.getElementById('menu');
  const title = document.getElementById('menu-title');
  if (!start || !menu || !title) return;
  event.preventDefault();
  void glideTo(menu.getBoundingClientRect().top + scrollY, 400).then(() => title.focus({ preventScroll: true }));
}, true);

// The players: the trailer's big play button over the reel, and each bonus clip's over its Short. A button plays its
// video inline and steps aside. While it shows, the video's own controls are off, as in v2 (they'd show through around
// it); they come back once it plays. The button also steps aside if the video starts some other way.
function setUpPlayer(button: HTMLButtonElement, video: HTMLVideoElement): void {
  const waiting = (yes: boolean) => {
    button.hidden = !yes;
    video.controls = !yes;
  };
  waiting(video.paused);
  button.addEventListener('click', () => {
    waiting(false);
    video.focus({ preventScroll: true });   // so a keyboard user lands on the video's controls, not on the page
    video.play().catch(() => waiting(true));
  });
  video.addEventListener('play', () => waiting(false));
}

document.addEventListener('astro:page-load', () => {
  for (const holder of document.querySelectorAll('#reel, figure.clip')) {
    const button = holder.querySelector<HTMLButtonElement>('button.trailer-play, button.clip-play');
    const video = holder.querySelector('video');
    if (button && video) setUpPlayer(button, video);
  }
});

// One video at a time: one starting pauses every other. play doesn't bubble, so this listens in the capture phase.
// The site's mute is for its sounds only: a video keeps its own sound.
document.addEventListener('play', event => {
  for (const video of document.querySelectorAll('video')) if (video !== event.target) video.pause();
}, true);

// Going back to the menu slides in reverse, as the browser's Back does: BACK TO MENU, CONTACT ME and the top bar's
// name.
document.addEventListener('astro:before-preparation', event => {
  if (event.to.pathname === '/' && event.from.pathname !== '/') event.direction = 'back';
});

// Sound. A click plays the cue of the nearest [data-cue] (START the jingle, the tiles and NEXT LEVEL the whoosh, BACK
// TO MENU the back blip), and any other link or button the click. Nothing is fetched before the first click with
// sound on: that click makes the AudioContext and fetches all five files. A cue whose file isn't ready within 800 ms
// is skipped, not queued. Mute is remembered in localStorage where storage allows, and otherwise for the visit.

const READY_MS = 800;

/** localStorage, or null where even reading it throws (storage blocked). */
function storage(): Storage | null {
  try {
    return localStorage;
  } catch {
    return null;
  }
}

let muted = readMuted(storage());   // the truth for this visit, whatever storage does
let context: AudioContext | null = null;
let loading: Map<Cue, Promise<AudioBuffer | null>> | null = null;
const buffers = new Map<Cue, AudioBuffer>();
let lastHover: number | null = null;

/** Fetches and decodes the five files, once. Each promise holds its cue's sound, or null if it failed. */
function load(audio: AudioContext) {
  loading ??= new Map(CUES.map(cue => [cue, fetch(CUE_FILE[cue])
    .then(response => (response.ok ? response.arrayBuffer() : Promise.reject(new Error(response.statusText))))
    .then(data => audio.decodeAudioData(data))
    .then(buffer => {
      buffers.set(cue, buffer);
      return buffer;
    })
    .catch(() => null)] as const));
  return loading;
}

function start(audio: AudioContext, buffer: AudioBuffer) {
  const source = audio.createBufferSource();
  source.buffer = buffer;
  source.connect(audio.destination);
  source.start();
}

/** Plays a cue unless muted. The first call makes the AudioContext and starts the downloads. */
function play(cue: Cue) {
  if (muted) return;
  try {
    context ??= new AudioContext();
  } catch {
    return;   // no audio here: the page goes on without sound
  }
  const audio = context;
  if (audio.state === 'suspended') void audio.resume();
  const asked = performance.now();
  void load(audio).get(cue)!.then(buffer => {
    if (buffer && !muted && performance.now() - asked <= READY_MS) start(audio, buffer);
  });
}

/** Shows each mute button and sets it to the muted state: for the first page and after every page switch. */
function showMute() {
  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-mute]')) {
    button.hidden = false;
    button.setAttribute('aria-pressed', String(muted));
  }
}

document.addEventListener('astro:page-load', showMute);

document.addEventListener('click', event => {
  const target = event.target instanceof Element ? event.target : null;
  if (!target) return;
  if (target.closest('[data-mute]')) {
    muted = !muted;
    writeMuted(storage(), muted);
    showMute();
    if (!muted) play('click');   // the click is heard only as sound comes back on
    return;
  }
  const cue = parseCue(target.closest('[data-cue]')?.getAttribute('data-cue'));
  if (cue) play(cue);
  else if (target.closest('a, button')) play('click');
}, true);

// The hover blip: a mouse entering a [data-cue] element, at most once every 120 ms, and only once the files are in,
// so a hover never starts a download.
document.addEventListener('pointerover', event => {
  const hover = buffers.get('hover');
  const target = event.target instanceof Element ? event.target.closest('[data-cue]') : null;
  if (event.pointerType !== 'mouse' || muted || !context || !hover || !target) return;
  if (event.relatedTarget instanceof Node && target.contains(event.relatedTarget)) return;   // moving within it
  const now = performance.now();
  if (!hoverAllowed(now, lastHover)) return;
  lastHover = now;
  start(context, hover);
});
