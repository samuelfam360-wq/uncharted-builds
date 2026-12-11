// Slice 25: Web Audio player. Nothing runs until the first tap or key press,
// because browsers only allow sound after the player does something.
import { SFX, SONGS, midiHz, stepSeconds, type Area, type SfxName, type Tone } from "@/game/music";

const PREF = "guild-master-sound";
type Prefs = { sound: boolean; music: boolean };

let ac: AudioContext | null = null;
let master: GainNode | null = null;
let musicBus: GainNode | null = null;
let noise: AudioBuffer | null = null;
let prefs: Prefs = { sound: true, music: true };
let area: Area | null = null;
let stepIdx = 0, nextAt = 0, timer: ReturnType<typeof setInterval> | null = null;

export function loadPrefs(): Prefs {
  try { prefs = { ...prefs, ...JSON.parse(localStorage.getItem(PREF) ?? "{}") }; } catch { /* keep defaults */ }
  return prefs;
}
export function getPrefs(): Prefs { return prefs; }
export function setPrefs(p: Partial<Prefs>) {
  prefs = { ...prefs, ...p };
  try { localStorage.setItem(PREF, JSON.stringify(prefs)); } catch { /* private mode */ }
  if (musicBus && ac) musicBus.gain.setTargetAtTime(prefs.music ? 0.5 : 0, ac.currentTime, 0.05);
}

/** Call from a user gesture. Safe to call many times. */
export function unlockAudio() {
  if (typeof window === "undefined") return;
  if (!ac) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    master = ac.createGain(); master.gain.value = 0.6; master.connect(ac.destination);
    musicBus = ac.createGain(); musicBus.gain.value = prefs.music ? 0.5 : 0; musicBus.connect(master);
    noise = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state === "suspended") void ac.resume();
  if (!timer) timer = setInterval(schedule, 50);
}

function tone(t: Tone, start: number, out: AudioNode) {
  if (!ac || !noise) return;
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(t.vol, start + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, start + t.len);
  g.connect(out);
  if (t.wave === "noise") {
    const src = ac.createBufferSource(); src.buffer = noise;
    const f = ac.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = t.from > 1 ? t.from : 1200;
    src.connect(f); f.connect(g); src.start(start); src.stop(start + t.len + 0.02);
  } else {
    const o = ac.createOscillator(); o.type = t.wave;
    o.frequency.setValueAtTime(t.from, start);
    if (t.to !== t.from) o.frequency.exponentialRampToValueAtTime(Math.max(1, t.to), start + t.len);
    o.connect(g); o.start(start); o.stop(start + t.len + 0.02);
  }
}

export function sfx(name: SfxName) {
  if (!ac || !master || !prefs.sound || ac.state !== "running") return;
  const now = ac.currentTime;
  for (const t of SFX[name]) tone(t, now + t.at, master);
}

/** Switch the background loop. Same area keeps playing without a restart. */
export function playArea(a: Area) {
  if (a === area) return;
  area = a; stepIdx = 0;
  if (ac) nextAt = ac.currentTime + 0.1;
}

function schedule() {
  if (!ac || !musicBus || !area || ac.state !== "running") return;
  const song = SONGS[area], len = stepSeconds(song);
  if (nextAt < ac.currentTime) nextAt = ac.currentTime + 0.05;
  while (nextAt < ac.currentTime + 0.2) {
    const i = stepIdx % song.lead.length;
    const l = song.lead[i], b = song.bass[i % song.bass.length];
    if (l !== null) { const f = midiHz(song.root + l); tone({ at: 0, from: f, to: f, len: len * 0.9, wave: song.wave, vol: 0.05 }, nextAt, musicBus); }
    if (b !== null) { const f = midiHz(song.root + b); tone({ at: 0, from: f, to: f, len: len * 1.6, wave: "triangle", vol: 0.09 }, nextAt, musicBus); }
    nextAt += len; stepIdx++;
  }
}
