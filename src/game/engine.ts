import { BASIC_TITLES, MERGES, MERGE_CHAR_LEVEL, MERGE_MASTERY_LEVEL, MERGE_TITLE_BONUS_HP, SKILLS, SKILL_BONUS_PER_LEVEL, SKILL_CAP, SKILL_COOLDOWN, SKILL_DAMAGE_MULT, SKILL_UNLOCK_MASTERY, SLOT_UNLOCK_LEVELS, mergeTitleName, skillXpNeeded, JUNK_WEAPONS, MASTERIES, MASTERY_CAP, MASTERY_TITLE_LEVEL, MONSTER, TITLE_BONUS_HP, TRIAL_QUEST, masteryXpNeeded, type MasteryId, type Weapon } from "./content";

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
  facing: { x: number; y: number }; cds: number[]; atkFlash: number; flashRange: number; invuln: number;
};
export type Mastery = { level: number; xp: number };
export type Combined = { id: string; name: string; parts: [string, string] };
export type Flags = { registered: boolean; tested: boolean; questTaken: boolean; questDone: boolean };
export type GameState = {
  version: 2;
  name: string;
  backstoryId: string | null;
  formAnswer: number | null;
  testAnswers: number[];
  masteries: Record<MasteryId, Mastery>;
  weaponSlots: (string | null)[];
  skills: Record<string, { level: number; xp: number }>;
  combined: Combined[];
  skillCds: Record<string, number>;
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
  | { type: "title_earned"; id: string }
  | { type: "skill_unlocked"; id: string }
  | { type: "skill_used"; id: string; hits: number }
  | { type: "skill_level_up"; id: string; level: number };

export const START = { x: 3.5 * TILE, y: 11 * TILE };

export function newState(name = "Adventurer"): GameState {
  return {
    version: 2,
    name,
    backstoryId: null,
    formAnswer: null,
    testAnswers: [],
    masteries: newMasteries(),
    weaponSlots: [null, null, null, null],
    skills: {},
    combined: [],
    skillCds: {},
    titles: [],
    equippedTitle: null,
    flags: { registered: false, tested: false, questTaken: false, questDone: false },
    player: { x: START.x, y: START.y, hp: 10, maxHp: 10, coins: 0, exp: 0, level: 1, facing: { x: 0, y: 1 }, cds: [0, 0, 0, 0], atkFlash: 0, flashRange: 0, invuln: 0 },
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
    if (m.level === SKILL_UNLOCK_MASTERY) {
      const sk = SKILLS.find((x) => x.mastery === id);
      if (sk && !s.skills[sk.id]) { s.skills[sk.id] = { level: 1, xp: 0 }; ev.push({ type: "skill_unlocked", id: sk.id }); }
    }
    if (m.level === MASTERY_TITLE_LEVEL) {
      const t = BASIC_TITLES.find((x) => x.mastery === id);
      if (t && !s.titles.includes(t.id)) { s.titles.push(t.id); ev.push({ type: "title_earned", id: t.id }); }
    }
  }
}

export function titleBonusHp(titleId: string | null): number { return !titleId ? 0 : titleId.startsWith("merge-") ? MERGE_TITLE_BONUS_HP : TITLE_BONUS_HP; }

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

export function slotsUnlocked(level: number): number {
  return SLOT_UNLOCK_LEVELS.filter((l) => level >= l).length;
}

// Weapons in unlocked slots only, with their slot index.
export function equippedWeapons(s: GameState): { slot: number; weapon: Weapon }[] {
  const n = slotsUnlocked(s.player.level);
  const out: { slot: number; weapon: Weapon }[] = [];
  for (let i = 0; i < n; i++) {
    const w = JUNK_WEAPONS.find((x) => x.id === s.weaponSlots[i]);
    if (w) out.push({ slot: i, weapon: w });
  }
  return out;
}

// Put a weapon in a slot. The same weapon cannot sit in two slots (it moves). null empties the slot.
export function equipWeapon(s: GameState, slot: number, weaponId: string | null): boolean {
  if (slot < 0 || slot >= slotsUnlocked(s.player.level)) return false;
  if (weaponId !== null && !JUNK_WEAPONS.some((w) => w.id === weaponId)) return false;
  if (weaponId !== null) s.weaponSlots = s.weaponSlots.map((x) => (x === weaponId ? null : x));
  s.weaponSlots[slot] = weaponId;
  return true;
}

// ---- skills ----
export type SkillView = { id: string; name: string; mastery: MasteryId | null; parts?: [string, string] };

// Usable skills: base skills of equipped weapons' masteries (that are unlocked) plus all combined skills (max 8 shown on the bar).
export function skillBar(s: GameState): SkillView[] {
  const out: SkillView[] = [];
  for (const { weapon } of equippedWeapons(s)) {
    const sk = SKILLS.find((x) => x.mastery === weapon.mastery);
    if (sk && s.skills[sk.id] && !out.some((o) => o.id === sk.id)) out.push({ id: sk.id, name: sk.name, mastery: sk.mastery });
  }
  for (const c of s.combined) out.push({ id: c.id, name: c.name, mastery: null, parts: c.parts });
  return out.slice(0, 8);
}

function baseSkillPower(s: GameState, skillId: string): { damage: number; range: number } {
  const sk = SKILLS.find((x) => x.id === skillId)!;
  const w = JUNK_WEAPONS.find((x) => x.mastery === sk.mastery)!;
  const lvl = s.skills[skillId]?.level ?? 1;
  return { damage: Math.max(1, Math.round(w.damage * SKILL_DAMAGE_MULT * (1 + SKILL_BONUS_PER_LEVEL * (lvl - 1)))), range: w.range * 1.2 };
}

export function skillPower(s: GameState, id: string): { damage: number; range: number } | null {
  const c = s.combined.find((x) => x.id === id);
  if (c) {
    const [a, b] = c.parts.map((p) => baseSkillPower(s, p));
    const lvl = s.skills[id]?.level ?? 1;
    const mult = 1 + SKILL_BONUS_PER_LEVEL * (lvl - 1);
    return { damage: Math.max(1, Math.round((a.damage + b.damage) * mult)), range: Math.max(a.range, b.range) };
  }
  return SKILLS.some((x) => x.id === id) ? baseSkillPower(s, id) : null;
}

// Combine two UNLOCKED base skills into a new skill. Originals are kept. Each pair can be combined once.
export function combineSkills(s: GameState, a: string, b: string): Combined | null {
  if (a === b || !SKILLS.some((x) => x.id === a) || !SKILLS.some((x) => x.id === b) || !s.skills[a] || !s.skills[b]) return null;
  const [p, q] = [a, b].sort() as [string, string];
  const id = `combo-${p}+${q}`;
  if (s.combined.some((c) => c.id === id)) return null;
  const nameOf = (x: string) => SKILLS.find((k) => k.id === x)!.name;
  const c: Combined = { id, name: `[PLACEHOLDER combined skill: ${nameOf(p)} + ${nameOf(q)}]`, parts: [p, q] };
  s.combined.push(c);
  s.skills[id] = { level: 1, xp: 0 };
  return c;
}

// Cast the skill at this bar position. Hits every monster in range around the player. Skill mastery grows by use.
export function castSkill(s: GameState, index: number): GameEvent[] {
  const ev: GameEvent[] = [];
  const sk = skillBar(s)[index];
  if (!sk || (s.skillCds[sk.id] ?? 0) > 0) return ev;
  const pw = skillPower(s, sk.id);
  if (!pw) return ev;
  s.skillCds[sk.id] = SKILL_COOLDOWN;
  s.player.atkFlash = 0.2; s.player.flashRange = pw.range;
  let hits = 0;
  for (const m of s.monsters) {
    if (Math.hypot(m.x - s.player.x, m.y - s.player.y) <= pw.range + 10) { m.hp -= pw.damage; hits += 1; }
  }
  ev.push({ type: "skill_used", id: sk.id, hits });
  const st = (s.skills[sk.id] ??= { level: 1, xp: 0 });
  if (st.level < SKILL_CAP) {
    st.xp += 1;
    while (st.level < SKILL_CAP && st.xp >= skillXpNeeded(st.level)) {
      st.xp -= skillXpNeeded(st.level); st.level += 1;
      ev.push({ type: "skill_level_up", id: sk.id, level: st.level });
    }
  }
  return ev;
}

// ---- merges ----
export function mergeTitleId(mergeId: string): string { return `merge-${mergeId}`; }
export function mergeStatus(s: GameState, m: (typeof MERGES)[number]): "done" | "ready" | "locked" {
  if (s.titles.includes(mergeTitleId(m.id))) return "done";
  const ok = s.player.level >= MERGE_CHAR_LEVEL && s.masteries[m.a].level >= MERGE_MASTERY_LEVEL && s.masteries[m.b].level >= MERGE_MASTERY_LEVEL;
  return ok ? "ready" : "locked";
}
// Merging adds the merge title. Original masteries and basic titles stay.
export function doMerge(s: GameState, mergeId: string): GameEvent[] {
  const m = MERGES.find((x) => x.id === mergeId);
  if (!m || mergeStatus(s, m) !== "ready") return [];
  s.titles.push(mergeTitleId(m.id));
  return [{ type: "title_earned", id: mergeTitleId(m.id) }];
}
export function titleName(id: string): string {
  if (id.startsWith("merge-")) { const m = MERGES.find((x) => mergeTitleId(x.id) === id); return m ? mergeTitleName(m) : id; }
  return BASIC_TITLES.find((t) => t.id === id)?.name ?? id;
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
  p.atkFlash = Math.max(0, p.atkFlash - dt);
  p.invuln = Math.max(0, p.invuln - dt);

  let { dx, dy } = input;
  const len = Math.hypot(dx, dy);
  if (len > 1) { dx /= len; dy /= len; }
  if (len > 0.01) p.facing = { x: dx / Math.max(len, 1), y: dy / Math.max(len, 1) };
  const nx = p.x + dx * SPEED * dt, ny = p.y + dy * SPEED * dt;
  if (!blocked(nx, p.y)) p.x = nx;
  if (!blocked(p.x, ny)) p.y = ny;

  for (const id of Object.keys(s.skillCds)) s.skillCds[id] = Math.max(0, s.skillCds[id] - dt);
  for (let i = 0; i < p.cds.length; i++) p.cds[i] = Math.max(0, p.cds[i] - dt);
  if (input.attack) {
    for (const { slot, weapon: w } of equippedWeapons(s)) {
      if (p.cds[slot] > 0) continue;
      p.cds[slot] = w.cooldown; p.atkFlash = 0.12; p.flashRange = w.range;
      const f = p.facing, fl = Math.hypot(f.x, f.y) || 1;
      for (const m of s.monsters) {
        const to = { x: m.x - p.x, y: m.y - p.y };
        const d = Math.hypot(to.x, to.y);
        const facing = (to.x * f.x + to.y * f.y) / (fl * (d || 1)) > 0.2;
        if (d <= w.range + 10 && (facing || d < 14)) { m.hp -= w.damage; gainMastery(s, w.mastery, 1, ev); }
      }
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
