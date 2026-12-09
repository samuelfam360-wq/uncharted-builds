import { describe, expect, it } from "vitest";
import { applyDeath, blocked, newState, nearbySpot, step, TILE, spawnMonsters } from "./engine";

describe("engine", () => {
  it("walls block movement", () => {
    const s = newState();
    expect(blocked(5, 5)).toBe(true);
    s.player.x = 1.5 * TILE; s.player.y = 1.5 * TILE;
    for (let i = 0; i < 100; i++) step(s, { dx: -1, dy: 0, attack: false }, 0.05);
    expect(s.player.x).toBeGreaterThan(TILE);
  });
  it("player can walk from hall to field through the door", () => {
    const s = newState();
    s.player.x = 5.5 * TILE; s.player.y = 7.5 * TILE;
    s.monsters = [];
    for (let i = 0; i < 100; i++) step(s, { dx: 1, dy: 0, attack: false }, 0.05);
    expect(s.player.x).toBeGreaterThan(10 * TILE);
  });
  it("death takes 1 coin first", () => {
    const s = newState(); s.player.coins = 3; s.player.exp = 7;
    expect(applyDeath(s)).toBe("coin");
    expect(s.player.coins).toBe(2); expect(s.player.exp).toBe(7);
  });
  it("death takes 5 exp when no coins, never below 0", () => {
    const s = newState(); s.player.exp = 7;
    expect(applyDeath(s)).toBe("exp"); expect(s.player.exp).toBe(2);
    expect(applyDeath(s)).toBe("exp"); expect(s.player.exp).toBe(0);
    expect(applyDeath(s)).toBe("nothing");
  });
  it("killing the monster gives exp and coins and completes the quest", () => {
    const s = newState();
    s.flags.weaponId = "junk1"; s.flags.questTaken = true;
    s.player.x = 12 * TILE; s.player.y = 4.5 * TILE;
    s.monsters = [{ x: 12 * TILE + 20, y: 4.5 * TILE, hp: 2, hitCd: 5 }];
    s.player.facing = { x: 1, y: 0 };
    const ev = step(s, { dx: 0, dy: 0, attack: true }, 0.016);
    expect(ev.some((e) => e.type === "monster_killed")).toBe(true);
    expect(ev.some((e) => e.type === "quest_done")).toBe(true);
    expect(s.flags.questDone).toBe(true);
    expect(s.player.coins).toBeGreaterThan(0);
  });
  it("cannot attack without a weapon", () => {
    const s = newState();
    s.monsters = [{ x: s.player.x + 10, y: s.player.y, hp: 2, hitCd: 5 }];
    step(s, { dx: 0, dy: 0, attack: true }, 0.016);
    expect(s.monsters[0].hp).toBe(2);
  });
  it("monster hurts the player and a dead player respawns at start", () => {
    const s = newState(); s.player.hp = 1;
    s.monsters = [{ x: s.player.x + 5, y: s.player.y, hp: 6, hitCd: 0 }];
    const ev = step(s, { dx: 0, dy: 0, attack: false }, 0.016);
    expect(ev.some((e) => e.type === "player_died")).toBe(true);
    expect(s.player.hp).toBe(s.player.maxHp);
    expect(s.monsters).toHaveLength(spawnMonsters().length);
  });
  it("finds interaction spots", () => {
    const s = newState();
    s.player.x = 3.5 * TILE; s.player.y = 2.5 * TILE;
    expect(nearbySpot(s.player)).toBe("D");
  });
});
