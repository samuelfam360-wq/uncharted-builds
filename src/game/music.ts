// Slice 25: music and sound, written as data so it can be tested without a browser.
// Every sound is made in code with Web Audio; there are no audio files.

export type Area = "hall" | "meadow" | "cave" | "orchard" | "boss";

/** A step is a semitone offset from the song's root note, or null for a rest. */
export type Song = { name: string; bpm: number; root: number; wave: OscillatorType; lead: (number | null)[]; bass: (number | null)[] };

/** Frequency of a MIDI note number (69 is A4 = 440 Hz). */
export const midiHz = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

const _ = null;
export const SONGS: Record<Area, Song> = {
  hall: {
    name: "Lanterns of the Fallen Guild", bpm: 92, root: 62, wave: "triangle",
    lead: [0, _, 4, 7, 9, _, 7, 4, 5, _, 4, 2, 0, _, _, _, 0, _, 4, 7, 12, _, 11, 9, 7, _, 5, 4, 2, _, _, _],
    bass: [-12, _, _, _, -7, _, _, _, -10, _, _, _, -5, _, _, _, -12, _, _, _, -3, _, _, _, -7, _, _, _, -5, _, _, _],
  },
  meadow: {
    name: "Slimes on a Sunny Day", bpm: 124, root: 67, wave: "square",
    lead: [0, 4, 7, 4, 9, 7, 4, _, 2, 5, 9, 5, 7, _, _, _, 0, 4, 7, 12, 11, 7, 9, _, 7, 5, 4, 2, 0, _, _, _],
    bass: [-12, _, -5, _, -12, _, -5, _, -10, _, -3, _, -5, _, -5, _, -12, _, -5, _, -8, _, -3, _, -10, _, -5, _, -12, _, _, _],
  },
  cave: {
    name: "Drip, Drip, Something Is Watching", bpm: 84, root: 57, wave: "triangle",
    lead: [0, _, _, 3, _, _, 7, _, 6, _, _, 3, _, _, _, _, 0, _, _, 3, _, _, 10, _, 8, _, 7, _, 3, _, _, _],
    bass: [-12, _, _, _, _, _, _, _, -11, _, _, _, _, _, _, _, -12, _, _, _, _, _, _, _, -9, _, _, _, -11, _, _, _],
  },
  orchard: {
    name: "The Apples Are Not Friendly", bpm: 108, root: 60, wave: "sawtooth",
    lead: [0, 1, _, 5, 6, _, 5, 1, 0, _, 8, 7, _, 5, _, _, 0, 1, _, 5, 6, _, 10, 8, 7, _, 6, 5, 1, _, _, _],
    bass: [-12, _, -12, _, -6, _, -6, _, -7, _, -7, _, -11, _, -11, _, -12, _, -12, _, -6, _, -6, _, -4, _, -5, _, -11, _, _, _],
  },
  boss: {
    name: "Crown of Bad Ideas", bpm: 148, root: 57, wave: "square",
    lead: [0, 0, 12, 0, 10, 0, 8, 7, 0, 0, 12, 0, 13, 12, 10, 8, 0, 0, 12, 0, 10, 0, 15, 13, 12, _, 10, _, 8, 7, 3, _],
    bass: [-12, -12, -12, -12, -14, -14, -14, -14, -16, -16, -16, -16, -11, -11, -11, -11, -12, -12, -12, -12, -14, -14, -14, -14, -9, -9, -9, -9, -11, -11, -11, -11],
  },
};

/** Which song plays for a mode, zone and whether a boss is out. */
export function areaFor(mode: "hall" | "field", zone: number, bossOut: boolean): Area {
  if (mode === "hall") return "hall";
  if (bossOut) return "boss";
  return (["meadow", "cave", "orchard"] as const)[Math.max(0, Math.min(2, zone))];
}

/** Seconds per step (steps are eighth notes). */
export const stepSeconds = (song: Song) => 60 / song.bpm / 2;

export type SfxName = "swing" | "hit" | "kill" | "hurt" | "skill" | "level" | "menu" | "coin" | "stomp" | "boss" | "egg" | "die" | "jump";

/** One tone in a sound effect: start time, frequency sweep, length, wave and volume. */
export type Tone = { at: number; from: number; to: number; len: number; wave: OscillatorType | "noise"; vol: number };

export const SFX: Record<SfxName, Tone[]> = {
  swing: [{ at: 0, from: 900, to: 300, len: 0.08, wave: "noise", vol: 0.12 }],
  hit: [{ at: 0, from: 220, to: 90, len: 0.09, wave: "square", vol: 0.18 }, { at: 0, from: 1, to: 1, len: 0.05, wave: "noise", vol: 0.1 }],
  kill: [{ at: 0, from: 660, to: 660, len: 0.07, wave: "square", vol: 0.12 }, { at: 0.07, from: 990, to: 990, len: 0.1, wave: "square", vol: 0.12 }],
  hurt: [{ at: 0, from: 300, to: 120, len: 0.18, wave: "sawtooth", vol: 0.16 }],
  skill: [{ at: 0, from: 400, to: 1400, len: 0.22, wave: "triangle", vol: 0.16 }, { at: 0.05, from: 1, to: 1, len: 0.15, wave: "noise", vol: 0.06 }],
  level: [523, 659, 784, 1047].map((f, i) => ({ at: i * 0.09, from: f, to: f, len: 0.14, wave: "square" as const, vol: 0.12 })),
  menu: [{ at: 0, from: 880, to: 1100, len: 0.04, wave: "square", vol: 0.06 }],
  coin: [{ at: 0, from: 988, to: 988, len: 0.05, wave: "square", vol: 0.08 }, { at: 0.05, from: 1319, to: 1319, len: 0.12, wave: "square", vol: 0.08 }],
  stomp: [{ at: 0, from: 90, to: 35, len: 0.35, wave: "sine", vol: 0.35 }, { at: 0, from: 1, to: 1, len: 0.2, wave: "noise", vol: 0.12 }],
  boss: [{ at: 0, from: 110, to: 55, len: 0.6, wave: "sawtooth", vol: 0.18 }, { at: 0.2, from: 104, to: 52, len: 0.6, wave: "sawtooth", vol: 0.14 }],
  egg: [784, 988, 1175, 1568].map((f, i) => ({ at: i * 0.07, from: f, to: f, len: 0.12, wave: "triangle" as const, vol: 0.12 })),
  die: [{ at: 0, from: 440, to: 110, len: 0.7, wave: "triangle", vol: 0.18 }],
  jump: [{ at: 0, from: 300, to: 600, len: 0.1, wave: "square", vol: 0.06 }],
};
