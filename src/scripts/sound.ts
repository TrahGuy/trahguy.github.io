// The site's one script. It runs once per visit: ClientRouter switches pages without a reload, so the script stays
// loaded, and its page-by-page work runs on astro:page-load, which fires for the first page and after every switch.
// It runs the home's player, the play buttons of the bonus levels' clips (one video plays at a time), the slide back
// home, and the sounds with their mute button. Without it, each clip link on the home opens the clip file, the bonus
// clips play from their own controls, every page switch is a normal page load, and the site is silent.

import './opening';
import './street';
import { CUE_FILE, hoverAllowed, parseCue, readMuted, soundsFor, writeMuted, type Cue } from './sound-core';

// The bonus levels' clips: each one's play button plays its video inline and steps aside. While it shows, the video's
// own controls are off (they'd show through around it); they come back once it plays. The button also steps aside if
// the video starts some other way.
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

// The home's player: a clip link opens the page's one <dialog>, which plays the clip in its frame, with its name above
// and its credit line below. Closing it (its button, Escape, or a tap on the dim backdrop) stops and unloads the clip
// and puts focus back on the link. The click is caught in the capture phase, before the router's handler, which leaves
// alone a click whose default is already prevented. A click with a modifier key (a new tab, say) is left to the browser.
// An episode brings its English subtitles, on from the start; the video's own menu turns them off, and the next video keeps
// that choice.
let opener: HTMLElement | null = null;
let subtitles: TextTrackMode = 'showing';

document.addEventListener('click', event => {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[data-clip]') : null;
  const dialog = document.querySelector<HTMLDialogElement>('dialog.viewer');
  const video = dialog?.querySelector('video');
  if (!link || !dialog || !video) return;
  event.preventDefault();
  opener = link;
  const wide = link.hasAttribute('data-wide');
  dialog.querySelector('.player')!.classList.toggle('wide', wide);
  [video.width, video.height] = wide ? [1280, 720] : [720, 1280];
  dialog.querySelector('h2')!.textContent = link.dataset.name ?? '';
  dialog.querySelector('.credits')!.textContent = link.dataset.credit ?? '';
  video.poster = link.dataset.poster ?? '';
  if (link.dataset.subtitles) {
    const track = Object.assign(document.createElement('track'),
      { kind: 'subtitles', srclang: 'en', label: 'English', src: link.dataset.subtitles, default: true });
    video.append(track);
    track.track.mode = subtitles;
  }
  video.src = link.href;
  dialog.showModal();
  video.play().catch(() => {});   // refused (no gesture, say): its own controls still play it
}, true);

document.addEventListener('astro:page-load', () => {
  for (const holder of document.querySelectorAll('figure.clip')) {
    const button = holder.querySelector<HTMLButtonElement>('button.clip-play');
    const video = holder.querySelector('video');
    if (button && video) setUpPlayer(button, video);
  }
  const dialog = document.querySelector<HTMLDialogElement>('dialog.viewer');
  const video = dialog?.querySelector('video');
  if (!dialog || !video) return;
  dialog.querySelector('.close')?.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    video.pause();
    const track = video.querySelector('track');
    if (track) subtitles = track.track.mode;
    track?.remove();
    video.removeAttribute('src');
    video.load();
    play('close');
    opener?.focus({ preventScroll: true });
  });
});

// One video at a time: one starting pauses every other. play doesn't bubble, so this listens in the capture phase.
// The site's mute is for its sounds only: a video keeps its own sound. The opening's silent scene (video.moving) looks
// after itself, and never counts as a video playing.
document.addEventListener('play', event => {
  if (event.target instanceof Element && event.target.matches('.moving')) return;
  for (const video of document.querySelectorAll('video')) if (video !== event.target) video.pause();
}, true);

// Going home slides in reverse, as the browser's Back does: BACK TO MENU, CONTACT ME and the top bar's name.
document.addEventListener('astro:before-preparation', event => {
  if (event.to.pathname === '/' && event.from.pathname !== '/') event.direction = 'back';
});

// Sound. Each page names its set in its body's data-sounds: the home's quiet cinematic cues, or the game pages' arcade
// ones. A click plays the cue of the nearest [data-cue] (on the home: a clip opening, or the air of a page change; on
// a game page: START's jingle, the whoosh, the back blip), and any other link or button the page's click. Nothing is
// fetched before the first click with sound on: that click makes the AudioContext and fetches the page's set. A cue
// whose file isn't ready within 800 ms is skipped, not queued. Only one cue sounds at a time, none while a video plays,
// and one still sounding stops the moment a video starts. Mute is remembered in localStorage where storage allows, and
// otherwise for the visit; muting stops a cue at once.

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
const loading = new Map<Cue, Promise<AudioBuffer | null>>();
const buffers = new Map<Cue, AudioBuffer>();
let current: { source: AudioBufferSourceNode; gain: GainNode } | null = null;
let lastHover: number | null = null;

const sounds = () => soundsFor(document.body.dataset.sounds);

/** Fetches and decodes these cues, each once. Each promise holds its cue's sound, or null if it failed. */
function load(audio: AudioContext, cues: readonly Cue[]) {
  for (const cue of cues) {
    if (loading.has(cue)) continue;
    loading.set(cue, fetch(CUE_FILE[cue])
      .then(response => (response.ok ? response.arrayBuffer() : Promise.reject(new Error(response.statusText))))
      .then(data => audio.decodeAudioData(data))
      .then(buffer => {
        buffers.set(cue, buffer);
        return buffer;
      })
      .catch(() => null));
  }
}

/** Whether a video on the page is playing: the interface keeps quiet while one does. */
const videoPlaying = () => [...document.querySelectorAll<HTMLVideoElement>('video:not(.moving)')].some(v => !v.paused && !v.ended && v.readyState > 2);

/** Stops the cue that is sounding, with a 15 ms fade so the cut doesn't click. */
function stopSound() {
  if (!current || !context) return;
  const { source, gain } = current;
  const now = context.currentTime;
  gain.gain.setValueAtTime(gain.gain.value, now);
  gain.gain.linearRampToValueAtTime(0, now + 0.015);
  source.stop(now + 0.02);
  current = null;
}

function start(audio: AudioContext, buffer: AudioBuffer) {
  stopSound();   // one cue at a time
  const source = audio.createBufferSource();
  const gain = audio.createGain();
  source.buffer = buffer;
  source.connect(gain).connect(audio.destination);
  source.onended = () => { if (current?.source === source) current = null; };
  source.start();
  current = { source, gain };
}

/** Plays a cue unless muted or a video is playing. The first call makes the AudioContext and fetches the page's set. */
function play(cue: Cue) {
  if (muted || videoPlaying()) return;
  try {
    context ??= new AudioContext();
  } catch {
    return;   // no audio here: the page goes on without sound
  }
  const audio = context;
  if (audio.state === 'suspended') void audio.resume();
  const asked = performance.now();
  load(audio, [...sounds().cues, cue]);
  void loading.get(cue)!.then(buffer => {
    if (buffer && !muted && !videoPlaying() && performance.now() - asked <= READY_MS) start(audio, buffer);
  });
}

// A cue still sounding stops as a video starts, so it never runs over the video's own opening sound.
document.addEventListener('playing', event => {
  if (!(event.target instanceof Element && event.target.matches('.moving'))) stopSound();
}, true);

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
    if (muted) stopSound();
    else play(sounds().on);   // heard only as sound comes back on
    return;
  }
  if (target.closest('dialog')) return;   // the player's own controls are silent; closing it plays its cue
  const cue = parseCue(target.closest('[data-cue]')?.getAttribute('data-cue'));
  if (cue) play(cue);
  else if (target.closest('a, button')) play(sounds().click);
}, true);

// The hover sound: a mouse entering a [data-cue] element, at most once per the page's gap, never over another cue,
// and only once the files are in, so a hover never starts a download.
document.addEventListener('pointerover', event => {
  const set = sounds();
  const hover = buffers.get(set.hover);
  const target = event.target instanceof Element ? event.target.closest('[data-cue]') : null;
  if (event.pointerType !== 'mouse' || muted || !context || !hover || !target || current || videoPlaying()) return;
  if (event.relatedTarget instanceof Node && target.contains(event.relatedTarget)) return;   // moving within it
  const now = performance.now();
  if (!hoverAllowed(now, lastHover, set.hoverGapMs)) return;
  lastHover = now;
  start(context, hover);
});
