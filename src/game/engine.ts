import { BASIC_TITLES, JUNK_WEAPONS, MASTERIES, MASTERY_CAP, MASTERY_TITLE_LEVEL, MONSTER, TITLE_BONUS_HP, TRIAL_QUEST, masteryXpNeeded, type MasteryId, type Weapon } from "./content";

export const TILE = 32;
export const MAP_W = 20;
export const MAP_H = 15;

// # wall, . floor, g grass, D registration desk, T aptitude test, P junk weapon pile, S quest board spot
const ROWS = [
  "####################",
  "#......#...........#",
  "#.D....#...........#",
  "#......#...gggggg..#",
  "#..T...#..gggggggg.#",
  "#......#...gggggg..#",
  "#.....P#...........#",
  "#......+...........#",
  "#......#...gggggg..#",
  "#..S...#..gggggggg.#",
  "#......#...gggggg..#",
  "#......#...........#",
  "#......#...........#",
  "#......#...........#",
  "####################",
];
export const GRID = ROWS.map((r) => r.padEnd(MAP_W, "#").slice(0, MAP_W));

export type Spot = "D" | "T" | "P" | "S";
export const SPOT_LABEL: Record<Spot, string> = {
  D: "Registration desk",
  T: "Aptitude test",
  P: "Junk weapon pile",
  S: "Quest board",
};

export type Monster = { x: number; y: number; hp: number; hitCd: number };
export type Player = {
  x: number; y: number; hp: number; maxHp: number;
  coins: number; exp: number; level: number;
  facing: { x: number; y: number }; atkCd: number; atkFlash: number; invuln: number;
};
export type Mastery = { level: number; xp: number };
export type Flags = { registered: boolean; tested: boolean; weaponId: string | null; questTaken: boolean; questDone: boolean };
export type GameState = {
  version: 2;
  name: string;
  backstoryId: string | null;
  formAnswer: number | null;
  testAnswers: number[];
  masteries: Record<MasteryId, Mastery>;
  titles: string[];
  equippedTitle: string | null;
  flags: Flags;
  player: Player;
  monsters: Monster[];
};
export type GameEvent =
  | { type: "monster_killed"; exp: number; coins: number }
  | { type: "player_hit"; amount: number }
  | { type: "player_died"; lost: "coin" | "exp" | "nothing" }
  | { type: "level_up"; level: number }
  | { type: "quest_done" }
  | { type: "mastery_level_up"; mastery: MasteryId; level: number }
  | { type: "title_earned"; id: string };

export const START = { x: 3.5 * TILE, y: 11 * TILE };

export function newState(name = "Adventurer"): GameState {
  return {
    version: 2,
    name,
    backstoryId: null,
    formAnswer: null,
    testAnswers: [],
    masteries: newMasteries(),
    titles: [],
    equippedTitle: null,
    flags: { registered: false, tested: false, weaponId: null, questTaken: false, questDone: false },
    player: { x: START.x, y: START.y, hp: 10, maxHp: 10, coins: 0, exp: 0, level: 1, facing: { x: 0, y: 1 }, atkCd: 0, atkFlash: 0, invuln: 0 },
    monsters: spawnMonsters(),
  };
}

export function newMasteries(): Record<MasteryId, Mastery> {
  return Object.fromEntries(MASTERIES.map((m) => [m.id, { level: 1, xp: 0 }])) as Record<MasteryId, Mastery>;
}

// Mastery grows by use: +1 xp per hit with that weapon.
export function gainMastery(s: GameState, id: MasteryId, xp: number, ev: GameEvent[]) {
  const m = s.masteries[id];
  if (m.level >= MASTERY_CAP) return;
  m.xp += xp;
  while (m.level < MASTERY_CAP && m.xp >= masteryXpNeeded(m.level)) {
    m.xp -= masteryXpNeeded(m.level);
    m.level += 1;
    ev.push({ type: "mastery_level_up", mastery: id, level: m.level });
    if (m.level === MASTERY_TITLE_LEVEL) {
      const t = BASIC_TITLES.find((x) => x.mastery === id);
      if (t && !s.titles.includes(t.id)) { s.titles.push(t.id); ev.push({ type: "title_earned", id: t.id }); }
    }
  }
}

export function titleBonusHp(titleId: string | null): number { return titleId ? TITLE_BONUS_HP : 0; }

// Equip one title (or none). Free to switch. The bonus changes max HP.
export function equipTitle(s: GameState, id: string | null): boolean {
  if (id !== null && !s.titles.includes(id)) return false;
  const diff = titleBonusHp(id) - titleBonusHp(s.equippedTitle);
  s.equippedTitle = id;
  s.player.maxHp += diff;
  s.player.hp = Math.min(Math.max(s.player.hp + Math.max(diff, 0), 1), s.player.maxHp);
  return true;
}

export function spawnMonsters(): Monster[] {
  return [{ x: 15 * TILE, y: 4.5 * TILE, hp: MONSTER.hp, hitCd: 0 }];
}

export function tileAt(px: number, py: number): string {
  const c = Math.floor(px / TILE), r = Math.floor(py / TILE);
  if (r < 0 || c < 0 || r >= MAP_H || c >= MAP_W) return "#";
  return GRID[r][c];
}

const SOLID = new Set(["#", "D", "T", "P", "S"]);
const R = 9; // player half-size
export function blocked(x: number, y: number): boolean {
  for (const [ox, oy] of [[-R, -R], [R, -R], [-R, R], [R, R]]) if (SOLID.has(tileAt(x + ox, y + oy))) return true;
  return false;
}

export function nearbySpot(p: { x: number; y: number }): Spot | null {
  const c = Math.floor(p.x / TILE), r = Math.floor(p.y / TILE);
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    const rr = r + dr, cc = c + dc;
    if (rr < 0 || cc < 0 || rr >= MAP_H || cc >= MAP_W) continue;
    const ch = GRID[rr][cc];
    if (ch === "D" || ch === "T" || ch === "P" || ch === "S") return ch;
  }
  return null;
}

export function weaponOf(s: GameState): Weapon | null {
  return JUNK_WEAPONS.find((w) => w.id === s.flags.weaponId) ?? null;
}

export type Input = { dx: number; dy: number; attack: boolean };
const SPEED = 90;
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

export function expNeeded(level: number): number { return 10 * level; }

// Level loss on death is NOT built yet (rule still open).
export function applyDeath(s: GameState): "coin" | "exp" | "nothing" {
  let lost: "coin" | "exp" | "nothing" = "nothing";
  if (s.player.coins > 0) { s.player.coins -= 1; lost = "coin"; }
  else if (s.player.exp > 0) { s.player.exp = Math.max(0, s.player.exp - 5); lost = "exp"; }
  s.player.hp = s.player.maxHp;
  s.player.x = START.x; s.player.y = START.y;
  s.monsters = spawnMonsters();
  return lost;
}

export function step(s: GameState, input: Input, dt: number): GameEvent[] {
  const ev: GameEvent[] = [];
  const p = s.player;
  p.atkCd = Math.max(0, p.atkCd - dt);
  p.atkFlash = Math.max(0, p.atkFlash - dt);
  p.invuln = Math.max(0, p.invuln - dt);

  let { dx, dy } = input;
  const len = Math.hypot(dx, dy);
  if (len > 1) { dx /= len; dy /= len; }
  if (len > 0.01) p.facing = { x: dx / Math.max(len, 1), y: dy / Math.max(len, 1) };
  const nx = p.x + dx * SPEED * dt, ny = p.y + dy * SPEED * dt;
  if (!blocked(nx, p.y)) p.x = nx;
  if (!blocked(p.x, ny)) p.y = ny;

  const w = weaponOf(s);
  if (input.attack && w && p.atkCd === 0) {
    p.atkCd = w.cooldown; p.atkFlash = 0.12;
    const f = p.facing, fl = Math.hypot(f.x, f.y) || 1;
    for (const m of s.monsters) {
      const to = { x: m.x - p.x, y: m.y - p.y };
      const d = Math.hypot(to.x, to.y);
      const facing = (to.x * f.x + to.y * f.y) / (fl * (d || 1)) > 0.2;
      if (d <= w.range + 10 && (facing || d < 14)) { m.hp -= w.damage; gainMastery(s, w.mastery, 1, ev); }
    }
  }

  for (const m of s.monsters) {
    m.hitCd = Math.max(0, m.hitCd - dt);
    const d = dist(m, p);
    if (m.hp > 0 && d < 160 && d > 12) {
      const mx = m.x + ((p.x - m.x) / d) * MONSTER.speed * dt, my = m.y + ((p.y - m.y) / d) * MONSTER.speed * dt;
      if (!blocked(mx, m.y)) m.x = mx;
      if (!blocked(m.x, my)) m.y = my;
    }
    if (m.hp > 0 && d < 20 && m.hitCd === 0 && p.invuln === 0) {
      m.hitCd = 0.8; p.invuln = 0.6; p.hp -= MONSTER.damage;
      ev.push({ type: "player_hit", amount: MONSTER.damage });
    }
  }

  const dead = s.monsters.filter((m) => m.hp <= 0);
  if (dead.length) {
    s.monsters = s.monsters.filter((m) => m.hp > 0);
    for (let i = 0; i < dead.length; i++) {
      ev.push({ type: "monster_killed", exp: MONSTER.exp, coins: MONSTER.coins });
      gain(s, MONSTER.exp, MONSTER.coins, ev);
      if (s.flags.questTaken && !s.flags.questDone) {
        s.flags.questDone = true;
        gain(s, TRIAL_QUEST.reward.exp, TRIAL_QUEST.reward.coins, ev);
        ev.push({ type: "quest_done" });
      }
    }
  }

  if (p.hp <= 0) ev.push({ type: "player_died", lost: applyDeath(s) });
  return ev;
}

function gain(s: GameState, exp: number, coins: number, ev: GameEvent[]) {
  s.player.exp += exp; s.player.coins += coins;
  while (s.player.exp >= expNeeded(s.player.level)) {
    s.player.exp -= expNeeded(s.player.level);
    s.player.level += 1; s.player.maxHp += 1; s.player.hp = s.player.maxHp;
    ev.push({ type: "level_up", level: s.player.level });
  }
}

// Monster respawn so the field is never empty after the first kill.
export function respawnIfEmpty(s: GameState) {
  if (s.monsters.length === 0) s.monsters = spawnMonsters();
}
