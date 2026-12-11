import { describe, expect, it } from "vitest";
import { SFX, SONGS, areaFor, midiHz, stepSeconds } from "./music";

describe("slice 25: music and sound", () => {
  it("tunes A4 to 440 Hz and an octave up to 880 Hz", () => {
    expect(midiHz(69)).toBeCloseTo(440);
    expect(midiHz(81)).toBeCloseTo(880);
  });
  it("has a loop for the hall, each field and bosses, with sane lengths and tempos", () => {
    for (const song of Object.values(SONGS)) {
      expect(song.lead.length).toBe(32);
      expect(song.bass.length).toBe(32);
      expect(stepSeconds(song)).toBeGreaterThan(0.15);
      expect(stepSeconds(song)).toBeLessThan(0.4);
      for (const n of [...song.lead, ...song.bass]) if (n !== null) { expect(midiHz(song.root + n)).toBeGreaterThan(40); expect(midiHz(song.root + n)).toBeLessThan(2000); }
    }
  });
  it("picks the right loop for where you are", () => {
    expect(areaFor("hall", 2, false)).toBe("hall");
    expect(areaFor("field", 0, false)).toBe("meadow");
    expect(areaFor("field", 1, false)).toBe("cave");
    expect(areaFor("field", 2, false)).toBe("orchard");
    expect(areaFor("field", 1, true)).toBe("boss");
  });
  it("keeps every sound effect short and quiet", () => {
    for (const tones of Object.values(SFX)) for (const t of tones) { expect(t.at + t.len).toBeLessThan(1.2); expect(t.vol).toBeLessThanOrEqual(0.35); }
  });
});
