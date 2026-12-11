import { describe, expect, it } from "vitest";
import { COOP_STALE_MS, PARTY_BONUS, channelName, cleanName, livePeers, parsePeer, partyMult, roomCode, type Peer } from "./coop";
import { enterField, newState, step } from "./engine";
import { saveJson } from "./save";

const peer = (o: Partial<Peer> = {}): Peer => ({ id: "b", name: "Bo", x: 100, y: 0, zone: 0, mode: "field", face: 1, cls: "free", atk: false, at: 0, ...o });

describe("slice 30: co-op", () => {
  it("cleans room codes and names", () => {
    expect(roomCode(" ab-12 cd!! ")).toBe("AB12CD");
    expect(roomCode("")).toBe("OPEN");
    expect(channelName("xy")).toBe("rank-f-rising:XY");
    expect(cleanName("  <b>Sam</b>  ")).toBe("bSamb");
    expect(cleanName("")).toBe("Adventurer");
    expect(cleanName("a".repeat(40)).length).toBe(16);
  });
  it("only accepts well-formed messages from others", () => {
    expect(parsePeer({ id: "me", x: 1, y: 1, zone: 0, mode: "field", face: 1 }, "me", 0)).toBeNull();
    expect(parsePeer({ id: "x", x: "1", y: 1, zone: 0, mode: "field", face: 1 }, "me", 0)).toBeNull();
    expect(parsePeer({ id: "x", x: 1, y: 1, zone: 0, mode: "moon", face: 1 }, "me", 0)).toBeNull();
    const p = parsePeer({ id: "x", name: "Kit", x: 5, y: 6, zone: 9, mode: "hall", face: -3, cls: "<script>" }, "me", 50)!;
    expect(p).toMatchObject({ id: "x", name: "Kit", zone: 2, face: -1, cls: "none", at: 50 });
  });
  it("drops silent partners and keeps one partner per room", () => {
    const m = new Map<string, Peer>([["a", peer({ id: "a", at: 0 })], ["b", peer({ id: "b", at: 1000 })], ["c", peer({ id: "c", at: 2000 })]]);
    expect(livePeers(m, 2000).map((p) => p.id)).toEqual(["a"]);
    expect(livePeers(m, COOP_STALE_MS + 500).map((p) => p.id)).toEqual(["b"]);
    expect(m.has("a")).toBe(false);
  });
  it("gives the party bonus only near a partner in the same field", () => {
    expect(partyMult([peer({ x: 200 })], "field", 0, 100)).toBeCloseTo(1 + PARTY_BONUS);
    expect(partyMult([peer({ x: 2000 })], "field", 0, 100)).toBe(1);
    expect(partyMult([peer({ zone: 1 })], "field", 0, 100)).toBe(1);
    expect(partyMult([peer({ mode: "hall" })], "hall", 0, 100)).toBe(1);
  });
  it("pays the bonus on kills and never saves it", () => {
    const killExp = (mult?: number) => {
      const s = newState(); s.zone = 2; enterField(s); s.partyMult = mult;
      s.monsters = s.monsters.slice(0, 1); s.monsters[0].hp = 0;
      const ev = step(s, { dx: 0, dy: 0, attack: false, jump: false }, 0.016);
      return { s, kill: ev.find((e) => e.type === "monster_killed") as { exp: number; coins: number } };
    };
    const solo = killExp(), duo = killExp(1 + PARTY_BONUS);
    expect(duo.kill.exp).toBe(Math.round(solo.kill.exp * (1 + PARTY_BONUS)));
    expect(duo.kill.coins).toBeGreaterThanOrEqual(solo.kill.coins);
    expect(JSON.parse(saveJson(duo.s)).partyMult).toBeUndefined();
  });
});
