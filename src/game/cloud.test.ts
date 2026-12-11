import { describe, expect, it } from "vitest";
import { compareSaves, needsPush, saveSummary } from "./cloud";
import { newState } from "./engine";
import { migrate, saveJson } from "./save";

describe("online save (slice 16)", () => {
  it("uploads when there is no online save yet, skips when both match, and asks when they differ", () => {
    const s = newState();
    const json = saveJson(s);
    expect(compareSaves(json, 1, null)).toBe("upload");
    expect(compareSaves(json, 1, { save: JSON.parse(json), savedAt: 2 })).toBe("same");
    const other = newState(); other.player.level = 7;
    expect(compareSaves(json, 1, { save: other, savedAt: 2 })).toBe("choose");
  });
  it("only pushes a changed save, never shots in flight, and an online save loads back through migrate", () => {
    const s = newState();
    s.shots.push({ x: 1, y: 1, vx: 1, vy: 0, left: 9, weaponId: "junk-arrow", mastery: "arrow", pierce: false, hit: [] });
    const json = saveJson(s);
    expect(JSON.parse(json).shots).toEqual([]);
    expect(needsPush(null, json)).toBe(true);
    expect(needsPush(json, json)).toBe(false);
    s.player.coins += 1;
    expect(needsPush(json, saveJson(s))).toBe(true);
    const back = migrate(JSON.parse(saveJson(s)));
    expect(back.player.coins).toBe(s.player.coins);
    expect(saveSummary(back, null)).toBe(`Lv 1, Rank F, ${s.player.coins} coins`);
  });
});
