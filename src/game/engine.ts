import { FIELD_H, FIELD_PX_W, FIELD_START, FIELD_SPEED, FTILE, GRAVITY, GROUND_TOP, JUMP_V, MAX_FALL, MH, MW, PH, PW, SPAWN_COLS, SPECIAL_COL, isFloor, tileAtPx } from "./field";
import { BOSSES, BOSS_SUMMON_KILLS, BOSS_STOMP_SECONDS, BOSS_STOMP_RANGE, BOSS_SCALE, BOSS_EGG_SECONDS, EGG_HATCH_SECONDS, EGG_TAMING_LEVEL, BRIBE_CAUGHT_CHANCE, BRIBE_DISCOUNT, BOUGHT_TITLE_COINS, bribeCost, PROFESSIONS, PROF_CAP, profXpNeeded, PROF_BONUS_PER_LEVEL, MERCHANT_ROLL, COOK_HEAL, PROPERTIES, RENT_CAP_HOURS, FLIP_PROFIT, type ProfessionId, SEASON_MONTHS, SEASONAL_TITLES, type SeasonStat, BOND_HEARTS, BOND_PER_HEART, BOND_GAIN, TRAIT_COST, TRAIT_SLOT_HEARTS, BREED_LEVEL, BREED_TAMING_LEVEL, PET_TRAITS, LEARNABLE_TRAITS, SPECIES_TRAIT, TAME_HP_SHARE, TAME_REACH, PET_LEVEL_CAP, PET_ATTACK_SECONDS, PET_POINTS, PET_CAP_MULT, PET_RANGE, PET_LIMIT, petExpNeeded, TAME_CONDITIONS, RANK_QUESTS, SPECIES, ZONE_SPECIES, SKILL_TIER_DAMAGE, SKILL_TIER_RANGE, HIDDEN_TITLES, SLIME_MERCY_DEATHS, SLIME_MERCY_MISS, LAST_BREATH_DAMAGE, JUNK_CONNOISSEUR_DAMAGE, LEVEL_LOSS_CHANCE, ACCOUNTANT_MULT, BOARD_MANAGER_COINS, COOK_MAX_HP, FRONT_DESK_KILL_CUT, PET_KEEPER_COINS, ALLIES, allyRankCost, FUNDS_PER_QUEST, WIN_FUNDS, WIN_RANK, PREVIEW_MAX_EXAMPLES, TIPS, HEALER_ID, STAFF, EXAM_DAMAGE, EXAM_HP_MULT, RANKS, SEAL_RANK, SPECIAL_HP_MULT, ZONES, rankReq, BASIC_TITLES, MERGES, MERGE_CHAR_LEVEL, MERGE_MASTERY_LEVEL, MERGE_TITLE_BONUS_HP, SKILLS, SKILL_BONUS_PER_LEVEL, SKILL_CAP, SKILL_COOLDOWN, SLOT_UNLOCK_LEVELS, mergeTitleName, skillXpNeeded, JUNK_WEAPONS, MASTERIES, MASTERY_CAP, MASTERY_TITLE_LEVEL, MONSTER, TITLE_BONUS_HP, TRIAL_QUEST, masteryXpNeeded, type MasteryId, type Weapon } from "./content";

export const TILE = 32;
export const MAP_W = 20;
export const MAP_H = 15;

// Guild hall (top-down). # wall, . floor, D desk, T test, P junk pile, S quest board, G zone gate, H hiring board, M sealed door, E door to the field (side-scrolling).
const ROWS = [
  "####################",
  "#....M.............#",
  "#.D................#",
  "#..................#",
  "#..T...............#",
  "#..................#",
  "#.....P............#",
  "#..................E",
  "#..................#",
  "#..S...............#",
  "#..................#",
  "#..................#",
  "#....H...........G.#",
  "#..................#",
  "####################",
];
export const GRIDS = [ROWS.map((r) => r.padEnd(MAP_W, "#").slice(0, MAP_W))];
export const GRID = GRIDS[0];

export type Spot = "D" | "T" | "P" | "S" | "G" | "H" | "M";
export type Mode = "hall" | "field";
export const SPOT_LABEL: Record<Spot, string> = {
  D: "Registration desk",
  T: "Aptitude test",
  P: "Junk weapon pile",
  S: "Quest board",
  G: "Field gate",
  H: "Hiring board",
  M: "Sealed door",
};

export type MonsterKind = "normal" | "special" | "exam" | "boss";
export type Monster = { x: number; y: number; hp: number; maxHp?: number; kind?: MonsterKind; hitCd: number; dir?: number; species?: string; nonTamerHit?: boolean; hitsOnPlayer?: number; atkCd?: number };
// A tamed pet. One can be out at a time; it follows you and fights.
export type Pet = {
  id: string; species: string; level: number; exp: number; petPoints: number; kills: number; active: boolean;
  bond?: number; outSecs?: number; learned?: string[]; traits?: string[];
  base?: number; cap?: number; parents?: [string, string]; // only for bred pets
};
// A flying shot from a ranged or magic weapon. Not kept in saves.
export type Shot = { x: number; y: number; vx: number; vy: number; left: number; weaponId: string; mastery: MasteryId; pierce: boolean; hit: Monster[] };
export type ActiveQuest = { type: "rank"; kills: number; questId?: string } | { type: "special" } | { type: "exam" };
export type RankProgress = { quests: number; special: boolean; exam: boolean };
export type Player = {
  x: number; y: number; hp: number; maxHp: number;
  coins: number; exp: number; level: number;
  vy?: number; onGround?: boolean;
  facing: { x: number; y: number }; cds: number[]; atkFlash: number; flashRange: number; invuln: number;
};
export type Mastery = { level: number; xp: number };
// This season's counters and the seasonal titles earned (offline is fine) but not yet claimed online.
export type SeasonProgress = { id: string; kills: number; tames: number; quests: number; earned: string[] };
export type Combined = { id: string; name: string; parts: [string, string] };
export type Flags = { registered: boolean; tested: boolean; questTaken: boolean; questDone: boolean };
// Counters for hidden titles (and later the play reports).
export type Stats = { slimeDeaths: number; weaponsUsed: string[]; lastHitBy: string | null };
export const newStats = (): Stats => ({ slimeDeaths: 0, weaponsUsed: [], lastHitBy: null });
export type ProfessionState = { level: number; xp: number; readyAt: number };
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
  rank: number;
  rankProgress: RankProgress;
  active: ActiveQuest | null;
  sealed: boolean;
  staff: string[];
  guildFunds: number;
  allies: { id: string; rank: number }[];
  won: boolean;
  tips: string[];
  stats: Stats;
  zone: number;
  mode: Mode;
  player: Player;
  monsters: Monster[];
  shots: Shot[];
  pets: Pet[];
  season: SeasonProgress;
  professions: Record<ProfessionId, ProfessionState>;
  eggs: { boss: string; carried: number }[]; // boss eggs you carry (seconds carried through the boss's field)
  eggsGot: string[]; // bosses whose egg you have had (one egg per boss)
  fieldKills?: number; partyMult?: number; // kills this visit (a boss appears at BOSS_SUMMON_KILLS); not saved
  bossTimer?: number; // seconds since this visit's boss appeared; not saved
  properties: Record<string, { rentFrom: number }>; // owned properties and when their unpaid rent started
  tamed: string[]; // species tamed at least once (their hidden condition is then shown)
  petPos?: { x: number; y: number }; // where the pet out is drawn (not saved)
  petCd?: number;
};
export type GameEvent =
  | { type: "monster_killed"; exp: number; coins: number; name?: string }
  | { type: "player_hit"; amount: number }
  | { type: "player_died"; lost: "coin" | "exp" | "nothing"; levelLost?: boolean }
  | { type: "level_up"; level: number }
  | { type: "quest_done" }
  | { type: "mastery_level_up"; mastery: MasteryId; level: number }
  | { type: "title_earned"; id: string }
  | { type: "skill_unlocked"; id: string }
  | { type: "skill_used"; id: string; hits: number }
  | { type: "skill_level_up"; id: string; level: number }
  | { type: "rank_quest_done" }
  | { type: "special_done" }
  | { type: "exam_passed" }
  | { type: "rank_up"; rank: string }
  | { type: "master_sealed" }
  | { type: "zone_changed"; zone: number }
  | { type: "staff_hired"; id: string }
  | { type: "tip_added"; id: string }
  | { type: "guild_funds"; amount: number }
  | { type: "master_freed" }
  | { type: "ally_rank_up"; id: string; rank: string }
  | { type: "pet_tamed"; id: string; name: string }
  | { type: "tame_failed"; reason: string }
  | { type: "pet_level_up"; name: string; level: number }
  | { type: "pet_heart"; name: string; hearts: number }
  | { type: "pet_bred"; id: string; name: string }
  | { type: "seasonal_earned"; id: string }
  | { type: "prof_work"; id: ProfessionId; coins: number; note: string }
  | { type: "prof_level_up"; id: ProfessionId; level: number }
  | { type: "rent_collected"; coins: number }
  | { type: "property_bought"; id: string }
  | { type: "property_sold"; id: string; coins: number }
  | { type: "bribe_caught"; coins: number }
  | { type: "boss_appeared"; name: string }
  | { type: "boss_stomp"; hit: boolean }
  | { type: "boss_defeated"; name: string }
  | { type: "egg_found"; name: string }
  | { type: "egg_hatched"; name: string };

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
    rank: 0,
    rankProgress: { quests: 0, special: false, exam: false },
    active: null,
    sealed: false,
    staff: [],
    guildFunds: 0,
    allies: [],
    won: false,
    tips: [],
    stats: newStats(),
    zone: 0,
    mode: "hall",
    player: { x: START.x, y: START.y, hp: 10, maxHp: 10, coins: 0, exp: 0, level: 1, facing: { x: 0, y: 1 }, cds: [0, 0, 0, 0], atkFlash: 0, flashRange: 0, invuln: 0 },
    monsters: [],
    shots: [],
    pets: [],
    tamed: [],
    professions: newProfessions(),
    eggs: [],
    eggsGot: [],
    properties: {},
    season: newSeason(),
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
    for (const sk of SKILLS) {
      if (sk.mastery === id && sk.unlockAt === m.level && !s.skills[sk.id]) { s.skills[sk.id] = { level: 1, xp: 0 }; ev.push({ type: "skill_unlocked", id: sk.id }); }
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

// Monsters for a field. An active special or exam quest adds its monster to the first zone's field.
export function spawnMonsters(zone = 0, active: ActiveQuest | null = null): Monster[] {
  const z = ZONES[zone] ?? ZONES[0];
  const cols = SPAWN_COLS[zone] ?? SPAWN_COLS[0];
  const kinds = ZONE_SPECIES[zone] ?? ZONE_SPECIES[0];
  const out: Monster[] = cols.slice(0, z.monsters).map((c, i) => {
    const sp = speciesById(kinds[i % kinds.length]);
    const hp = Math.max(1, Math.round(MONSTER.hp * z.hpMult * sp.hpMult));
    return { x: c * FTILE + 16, y: GROUND_TOP - MH, hp, maxHp: hp, kind: "normal" as MonsterKind, hitCd: 0, dir: -1, species: sp.id };
  });
  if (zone === 0 && active?.type === "special") out.push({ x: SPECIAL_COL * FTILE, y: GROUND_TOP - MH, hp: MONSTER.hp * SPECIAL_HP_MULT, maxHp: MONSTER.hp * SPECIAL_HP_MULT, kind: "special", hitCd: 0, dir: -1 });
  if (zone === 0 && active?.type === "exam") out.push({ x: SPECIAL_COL * FTILE, y: GROUND_TOP - MH, hp: MONSTER.hp * EXAM_HP_MULT, maxHp: MONSTER.hp * EXAM_HP_MULT, kind: "exam", hitCd: 0, dir: -1 });
  return out;
}

export const speciesById = (id: string | undefined) => SPECIES.find((x) => x.id === (id ?? "slime")) ?? BOSSES.find((x) => x.id === id) ?? SPECIES[0];
export const bossOfZone = (zone: number) => BOSSES.find((b) => b.zone === zone) ?? BOSSES[0];
// Half width and half height: a boss is drawn and hit at BOSS_SCALE size.
export const monW = (m: Monster) => MW * (m.kind === "boss" ? BOSS_SCALE : 1);
export const monH = (m: Monster) => MH * (m.kind === "boss" ? BOSS_SCALE : 1);
export const speciesOf = (m: Monster) => speciesById(m.species);

export function tileAt(px: number, py: number, zone = 0): string {
  const c = Math.floor(px / TILE), r = Math.floor(py / TILE);
  if (r < 0 || c < 0 || r >= MAP_H || c >= MAP_W) return "#";
  return (GRIDS[zone] ?? GRIDS[0])[r][c];
}

const SOLID = new Set(["#", "D", "T", "P", "S", "G", "H", "M"]);
const R = 9; // player half-size
export function blocked(x: number, y: number, zone = 0): boolean {
  for (const [ox, oy] of [[-R, -R], [R, -R], [-R, R], [R, R]]) if (SOLID.has(tileAt(x + ox, y + oy, zone))) return true;
  return false;
}

// The sealed door only counts once the master is sealed.
export function nearbySpot(p: { x: number; y: number }, zone = 0, sealed = false): Spot | null {
  const c = Math.floor(p.x / TILE), r = Math.floor(p.y / TILE);
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    const rr = r + dr, cc = c + dc;
    if (rr < 0 || cc < 0 || rr >= MAP_H || cc >= MAP_W) continue;
    const ch = (GRIDS[zone] ?? GRIDS[0])[rr][cc];
    if (ch === "M" ? sealed : "DTPSGH".includes(ch)) return ch as Spot;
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
    for (const sk of SKILLS) {
      if (sk.mastery === weapon.mastery && s.skills[sk.id] && !out.some((o) => o.id === sk.id)) out.push({ id: sk.id, name: sk.name, mastery: sk.mastery });
    }
  }
  for (const c of s.combined) out.push({ id: c.id, name: c.name, mastery: null, parts: c.parts });
  return out.slice(0, 8);
}

function baseSkillPower(s: GameState, skillId: string): { damage: number; range: number } {
  const sk = SKILLS.find((x) => x.id === skillId)!;
  const w = JUNK_WEAPONS.find((x) => x.mastery === sk.mastery)!;
  const lvl = s.skills[skillId]?.level ?? 1;
  const mult = SKILL_TIER_DAMAGE[sk.tier];
  return { damage: Math.max(1, Math.round(w.damage * mult * (1 + SKILL_BONUS_PER_LEVEL * (lvl - 1)))), range: w.range * SKILL_TIER_RANGE[sk.tier] };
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

// Slice 21: a combined skill is named from its parts: the first word of one and the last word of the other
// ("Rising Slash" + "Ember Flick" = "Rising Flick"). If that clashes with a real skill, both names are shown.
export function combinedSkillName(parts: [string, string]): string {
  const [a, b] = parts.map((x) => SKILLS.find((k) => k.id === x)?.name ?? x);
  const mix = `${a.split(" ")[0]} ${b.split(" ").slice(-1)[0]}`;
  return SKILLS.some((k) => k.name === mix) || mix === `${a} ${b}` ? `${a} + ${b}` : mix;
}

// Combine two UNLOCKED base skills into a new skill. Originals are kept. Each pair can be combined once.
export function combineSkills(s: GameState, a: string, b: string): Combined | null {
  if (a === b || !SKILLS.some((x) => x.id === a) || !SKILLS.some((x) => x.id === b) || !s.skills[a] || !s.skills[b]) return null;
  const [p, q] = [a, b].sort() as [string, string];
  const id = `combo-${p}+${q}`;
  if (s.combined.some((c) => c.id === id)) return null;
  const c: Combined = { id, name: combinedSkillName([p, q]), parts: [p, q] };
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
  const h = HIDDEN_TITLES.find((t) => t.id === id);
  if (h) return h.name;
  if (id.includes("@")) { const [base, season] = id.split("@"); const t = SEASONAL_TITLES.find((x) => x.id === base); return t ? `${t.name} (${seasonLabel(season)})` : id; }
  if (id.startsWith("merge-")) { const m = MERGES.find((x) => mergeTitleId(x.id) === id); return m ? mergeTitleName(m) : id; }
  return BASIC_TITLES.find((t) => t.id === id)?.name ?? id;
}

export type Input = { dx: number; dy: number; attack: boolean; jump?: boolean };
const SPEED = 90;
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

export function expNeeded(level: number): number { return 10 * level; }

// Death sends you back to the guild hall. The level-loss roll is separate (loseLevelRoll).
export function applyDeath(s: GameState): "coin" | "exp" | "nothing" {
  const p0 = s.player;
  let lost: "coin" | "exp" | "nothing" = "nothing";
  if (s.player.coins > 0) { s.player.coins -= 1; lost = "coin"; }
  else if (s.player.exp > 0) { s.player.exp = Math.max(0, s.player.exp - 5); lost = "exp"; }
  s.player.hp = s.player.maxHp;
  s.player.x = START.x; s.player.y = START.y;
  s.zone = 0; s.mode = "hall"; s.monsters = []; s.shots = [];
  p0.vy = 0;
  return lost;
}

// Weapon damage with hidden-title perks (equipped title only).
export function weaponDamage(s: GameState, w: Weapon): number {
  let d = w.damage;
  if (s.equippedTitle === "hidden-junk-connoisseur" && w.id.startsWith("junk-")) d += JUNK_CONNOISSEUR_DAMAGE;
  if (s.equippedTitle === "hidden-last-breath" && s.player.hp === 1) d += LAST_BREATH_DAMAGE;
  return d;
}
function hitMonster(s: GameState, m: Monster, w: Weapon, ev: GameEvent[]) {
  m.hp -= weaponDamage(s, w);
  if (w.mastery !== "tamer") m.nonTamerHit = true;
  gainMastery(s, w.mastery, 1, ev);
  if (!s.stats.weaponsUsed.includes(w.id)) { s.stats.weaponsUsed.push(w.id); checkHidden(s, ev); }
}
function fire(s: GameState, w: Weapon, x: number, y: number, dx: number, dy: number) {
  if (!w.shot) return;
  s.player.flashRange = 0;
  s.shots.push({ x, y, vx: dx * w.shot.speed, vy: dy * w.shot.speed, left: w.range, weaponId: w.id, mastery: w.mastery, pierce: w.shot.pierce, hit: [] });
}
const SHOT_HIT = 14; // placeholder: how close a shot must pass to hit
// Move shots, hit monsters (a piercing shot hits each monster once), drop shots that hit a wall or fly their range.
function moveShots(s: GameState, dt: number, ev: GameEvent[], wall: (x: number, y: number) => boolean) {
  const keep: Shot[] = [];
  for (const sh of s.shots) {
    const w = JUNK_WEAPONS.find((x) => x.id === sh.weaponId);
    const stepLen = Math.hypot(sh.vx, sh.vy) * dt;
    const n = Math.max(1, Math.ceil(stepLen / 6));
    let alive = !!w;
    for (let i = 0; i < n && alive; i++) {
      sh.x += (sh.vx * dt) / n; sh.y += (sh.vy * dt) / n; sh.left -= stepLen / n;
      if (sh.left <= 0 || wall(sh.x, sh.y)) { alive = false; break; }
      for (const m of s.monsters) {
        if (m.hp <= 0 || sh.hit.includes(m)) continue;
        if (Math.abs(m.x - sh.x) < SHOT_HIT + monW(m) - MW && Math.abs(m.y - sh.y) < SHOT_HIT + 6 + monH(m) - MH) {
          hitMonster(s, m, w!, ev); sh.hit.push(m);
          if (!sh.pierce) { alive = false; break; }
        }
      }
    }
    if (alive) keep.push(sh);
  }
  s.shots = keep;
}
function monsterHitsPlayer(s: GameState, m: Monster, ev: GameEvent[]) {
  const p = s.player;
  m.hitCd = 0.8; p.invuln = 0.6;
  const species = m.species ?? "slime";
  if (species === "slime" && s.equippedTitle === "hidden-slime-mercy" && rand() < SLIME_MERCY_MISS) return;
  const dmg = m.kind === "exam" ? EXAM_DAMAGE : speciesOf(m).damage;
  p.hp -= dmg; s.stats.lastHitBy = species;
  m.hitsOnPlayer = (m.hitsOnPlayer ?? 0) + 1;
  ev.push({ type: "player_hit", amount: dmg });
}
// Hidden titles: earned once, then shown by name instead of ???.
export function checkHidden(s: GameState, ev: GameEvent[], killedAtOneHp = false) {
  const earn = (id: string) => { if (!s.titles.includes(id)) { s.titles.push(id); ev.push({ type: "title_earned", id }); } };
  if (s.stats.slimeDeaths >= SLIME_MERCY_DEATHS) earn("hidden-slime-mercy");
  if (killedAtOneHp) earn("hidden-last-breath");
  if (JUNK_WEAPONS.every((w) => s.stats.weaponsUsed.includes(w.id))) earn("hidden-junk-connoisseur");
}

// Random source (tests can swap it).
let rand: () => number = Math.random;
export function setRandom(f: () => number) { rand = f; }

// Decided: dying can also cost a level. DRAFT condition: a LEVEL_LOSS_CHANCE roll, never below level 1.
export function loseLevelRoll(s: GameState): boolean {
  const p = s.player;
  if (p.level <= 1 || rand() >= LEVEL_LOSS_CHANCE) return false;
  p.level -= 1;
  p.maxHp = Math.max(1, p.maxHp - 1);
  p.hp = p.maxHp;
  p.exp = Math.min(p.exp, expNeeded(p.level) - 1);
  return true;
}

export function step(s: GameState, input: Input, dt: number): GameEvent[] {
  const ev: GameEvent[] = [];
  const p = s.player;
  p.atkFlash = Math.max(0, p.atkFlash - dt);
  p.invuln = Math.max(0, p.invuln - dt);
  if (s.mode === "field") { stepField(s, input, dt, ev); return ev; }

  let { dx, dy } = input;
  const len = Math.hypot(dx, dy);
  if (len > 1) { dx /= len; dy /= len; }
  if (len > 0.01) p.facing = { x: dx / Math.max(len, 1), y: dy / Math.max(len, 1) };
  const nx = p.x + dx * SPEED * dt, ny = p.y + dy * SPEED * dt;
  if (!blocked(nx, p.y, s.zone)) p.x = nx;
  if (!blocked(p.x, ny, s.zone)) p.y = ny;

  for (const id of Object.keys(s.skillCds)) s.skillCds[id] = Math.max(0, s.skillCds[id] - dt);
  for (let i = 0; i < p.cds.length; i++) p.cds[i] = Math.max(0, p.cds[i] - dt);
  if (input.attack) {
    for (const { slot, weapon: w } of equippedWeapons(s)) {
      if (p.cds[slot] > 0) continue;
      p.cds[slot] = w.cooldown; p.atkFlash = 0.12; p.flashRange = w.range;
      const f = p.facing, fl = Math.hypot(f.x, f.y) || 1;
      if (w.shot) { fire(s, w, p.x, p.y, f.x / fl, f.y / fl); continue; }
      for (const m of s.monsters) {
        const to = { x: m.x - p.x, y: m.y - p.y };
        const d = Math.hypot(to.x, to.y);
        const facing = (to.x * f.x + to.y * f.y) / (fl * (d || 1)) > 0.2;
        if (d <= w.range + 10 && (facing || d < 14)) hitMonster(s, m, w, ev);
      }
    }
  }
  moveShots(s, dt, ev, (x, y) => SOLID.has(tileAt(x, y, s.zone)));
  stepPet(s, dt, ev);

  for (const m of s.monsters) {
    m.hitCd = Math.max(0, m.hitCd - dt);
    const d = dist(m, p);
    if (m.hp > 0 && d < 160 && d > 12) {
      const sp = MONSTER.speed * speciesOf(m).speedMult;
      const mx = m.x + ((p.x - m.x) / d) * sp * dt, my = m.y + ((p.y - m.y) / d) * sp * dt;
      if (!blocked(mx, m.y, s.zone)) m.x = mx;
      if (!blocked(m.x, my, s.zone)) m.y = my;
    }
    if (m.hp > 0 && d < 20 && m.hitCd === 0 && p.invuln === 0) monsterHitsPlayer(s, m, ev);
  }

  if (tileAt(p.x, p.y) === "E") { enterField(s, ev); return ev; }
  settle(s, ev);
  return ev;
}

// Kill rewards and quests, then death. Shared by the hall and the field.
function settle(s: GameState, ev: GameEvent[]) {
  const p = s.player;
  const dead = s.monsters.filter((m) => m.hp <= 0);
  if (dead.length) {
    if (p.hp === 1) checkHidden(s, ev, true);
    s.monsters = s.monsters.filter((m) => m.hp > 0);
    for (const dm of dead) {
      bossKillCheck(s, dm, ev);
      const zm = 1 + s.zone; // placeholder: deeper zones pay more
      const sp = speciesOf(dm);
      const pm = s.partyMult ?? 1; // slice 30: co-op partner nearby
      const coins = Math.round((sp.coins * zm + (hasStaff(s, "pet-keeper") ? PET_KEEPER_COINS : 0)) * pm);
      const exp = Math.round(sp.exp * zm * pm);
      ev.push({ type: "monster_killed", exp, coins, name: sp.name });
      gain(s, exp, coins, ev);
      seasonCount(s, "kills", ev);
      petGain(s, sp.exp * zm, dm.kind === "special" || dm.kind === "exam" || dm.kind === "boss", ev);
      progressQuest(s, dm, ev);
      if (s.flags.questTaken && !s.flags.questDone) {
        s.flags.questDone = true;
        gain(s, TRIAL_QUEST.reward.exp, TRIAL_QUEST.reward.coins, ev);
        ev.push({ type: "quest_done" }); addFunds(s, FUNDS_PER_QUEST.trial, ev);
      }
    }
  }

  if (p.hp <= 0) {
    if ((s.stats.lastHitBy ?? "slime") === "slime") { s.stats.slimeDeaths += 1; checkHidden(s, ev); }
    ev.push(...addTip(s, "hidden"));
    const lost = applyDeath(s);
    const levelLost = loseLevelRoll(s);
    ev.push({ type: "player_died", lost, ...(levelLost ? { levelLost } : {}) });
  }
}

// ---- side-scrolling field ----
export function enterField(s: GameState, ev: GameEvent[] = []) {
  s.mode = "field";
  s.player.x = FIELD_START.x; s.player.y = FIELD_START.y; s.player.vy = 0; s.player.onGround = true;
  s.monsters = spawnMonsters(s.zone, s.active); s.shots = []; s.petPos = undefined;
  s.fieldKills = 0; s.bossTimer = undefined;
  ev.push({ type: "zone_changed", zone: s.zone });
}
export function leaveField(s: GameState) {
  s.mode = "hall";
  s.player.x = 17.5 * TILE; s.player.y = 7.5 * TILE; s.player.vy = 0;
  s.monsters = []; s.shots = []; s.petPos = undefined;
}
const floorUnder = (zone: number, x: number, y: number) => isFloor(tileAtPx(zone, x - PW + 1, y)) || isFloor(tileAtPx(zone, x + PW - 1, y));

/** Slice 27: a hero inside solid ground, below the floor, off the map or with a broken position is put back on the ground.
 * Old or odd saves could load the hero inside the floor rows, where they landed on the lower floor row and could not move. */
export function unstickPlayer(s: GameState): boolean {
  if (s.mode !== "field") return false;
  const p = s.player, z = s.zone;
  const solid = (x: number, y: number) => tileAtPx(z, x, y) === "#";
  const bad = !Number.isFinite(p.x) || !Number.isFinite(p.y) || p.y + PH > GROUND_TOP + 0.5 || p.y < -FIELD_H * FTILE
    || solid(p.x - PW + 1, p.y + PH - 1) || solid(p.x + PW - 1, p.y + PH - 1) || solid(p.x - PW + 1, p.y - PH) || solid(p.x + PW - 1, p.y - PH);
  if (!bad) return false;
  p.x = Number.isFinite(p.x) ? Math.max(PW + 2, Math.min(FIELD_PX_W - PW - 2, p.x)) : FIELD_START.x;
  p.y = GROUND_TOP - PH; p.vy = 0; p.onGround = true;
  return true;
}

function stepField(s: GameState, input: Input, dt: number, ev: GameEvent[]) {
  const p = s.player, z = s.zone;
  unstickPlayer(s);
  const dx = Math.max(-1, Math.min(1, input.dx));
  if (Math.abs(dx) > 0.05) p.facing = { x: Math.sign(dx), y: 0 };
  else if (p.facing.x === 0) p.facing = { x: 1, y: 0 };
  p.facing.y = 0;
  const nx = Math.min(FIELD_PX_W - PW, p.x + dx * FIELD_SPEED * dt);
  if (tileAtPx(z, nx + Math.sign(dx) * PW, p.y) !== "#") p.x = nx;
  if (p.x < PW) { leaveField(s); return; }

  if (input.jump && p.onGround) { p.vy = -JUMP_V; p.onGround = false; }
  p.vy = Math.min(MAX_FALL, (p.vy ?? 0) + GRAVITY * dt);
  const ny = p.y + p.vy * dt;
  p.onGround = false;
  if (p.vy >= 0) {
    const feetOld = p.y + PH, feetNew = ny + PH;
    let landed = false;
    for (let r = Math.floor(feetOld / FTILE); r <= Math.floor(feetNew / FTILE); r++) {
      const top = r * FTILE;
      if (top < feetOld - 0.01 || top > feetNew + 0.01) continue;
      if (floorUnder(z, p.x, top + 1)) { p.y = top - PH; p.vy = 0; p.onGround = true; landed = true; break; }
    }
    if (!landed) p.y = ny;
  } else {
    const headRow = Math.floor((ny - PH) / FTILE);
    if (tileAtPx(z, p.x - PW + 1, ny - PH) === "#" || tileAtPx(z, p.x + PW - 1, ny - PH) === "#") { p.y = (headRow + 1) * FTILE + PH; p.vy = 0; }
    else p.y = ny;
  }

  for (const id of Object.keys(s.skillCds)) s.skillCds[id] = Math.max(0, s.skillCds[id] - dt);
  for (let i = 0; i < p.cds.length; i++) p.cds[i] = Math.max(0, p.cds[i] - dt);
  if (input.attack) {
    for (const { slot, weapon: w } of equippedWeapons(s)) {
      if (p.cds[slot] > 0) continue;
      p.cds[slot] = w.cooldown; p.atkFlash = 0.12; p.flashRange = w.range;
      if (w.shot) { fire(s, w, p.x, p.y - 4, p.facing.x >= 0 ? 1 : -1, 0); continue; }
      for (const m of s.monsters) {
        const ahead = (m.x - p.x) * p.facing.x;
        if (ahead >= -12 && ahead <= w.range + monW(m) && Math.abs(m.y - p.y) < 26 + monH(m) - MH) hitMonster(s, m, w, ev);
      }
    }
  }
  moveShots(s, dt, ev, (x, y) => tileAtPx(z, x, y) === "#");
  stepPet(s, dt, ev);

  for (const m of s.monsters) {
    m.hitCd = Math.max(0, m.hitCd - dt);
    if (m.hp <= 0) continue;
    const dxp = p.x - m.x, dyp = p.y - m.y;
    const chase = Math.abs(dxp) < 200 && Math.abs(dyp) < 50;
    m.dir = m.dir ?? -1;
    if (chase && Math.abs(dxp) > 6) m.dir = Math.sign(dxp);
    if (!(chase && Math.abs(dxp) <= 6)) {
      const base = MONSTER.speed * speciesOf(m).speedMult;
      const speed = chase ? base : base * 0.5;
      const mx = m.x + m.dir * speed * dt;
      const edge = mx + m.dir * monW(m);
      const groundAhead = isFloor(tileAtPx(z, edge, m.y + monH(m) + 2));
      const wall = tileAtPx(z, edge, m.y) === "#";
      if (groundAhead && !wall) m.x = mx; else if (!chase) m.dir = -m.dir;
    }
    if (m.hitCd === 0 && p.invuln === 0 && Math.abs(dxp) < PW + monW(m) - 2 && Math.abs(dyp) < PH + monH(m) - 4) monsterHitsPlayer(s, m, ev);
    if (m.kind === "boss") bossStomp(s, m, dt, ev);
  }
  if (s.monsters.some((m) => m.kind === "boss")) s.bossTimer = (s.bossTimer ?? 0) + dt;
  carryEggs(s, dt, ev);
  settle(s, ev);
}

// ---- ranks ----
function progressQuest(s: GameState, m: Monster, ev: GameEvent[]) {
  const a = s.active;
  const kind = m.kind ?? "normal";
  if (!a) return;
  if (a.type === "rank") {
    const q = rankQuestById(a.questId);
    if (q.species && (m.species ?? "slime") !== q.species) return;
    a.kills += 1;
    if (a.kills >= rankQuestKills(s)) {
      s.rankProgress.quests += 1; s.active = null; ev.push({ type: "rank_quest_done" }); seasonCount(s, "quests", ev); addFunds(s, FUNDS_PER_QUEST.rank, ev);
      if (hasStaff(s, "quest-board-manager")) gain(s, 0, BOARD_MANAGER_COINS, ev);
    }
  } else if (a.type === "special" && kind === "special") {
    s.rankProgress.special = true; s.active = null; ev.push({ type: "special_done" }); addFunds(s, FUNDS_PER_QUEST.special, ev);
  } else if (a.type === "exam" && kind === "exam") {
    s.rankProgress.exam = true; s.active = null; ev.push({ type: "exam_passed" }); addFunds(s, FUNDS_PER_QUEST.exam, ev);
  }
}

export const rankName = (s: GameState) => RANKS[s.rank];

// Take a rank quest, the special quest or the exam. One at a time. Special and exam spawn their monster in the first zone's field.
export function startQuest(s: GameState, type: "rank" | "special" | "exam", questId?: string): boolean {
  if (s.active) return false;
  if (type === "rank" && questId && !availableRankQuests(s).some((q) => q.id === questId)) return false;
  if (s.rank >= RANKS.length - 1) return false;
  if (type === "special" && s.rankProgress.special) return false;
  if (type === "exam" && s.rankProgress.exam) return false;
  s.active = type === "rank" ? { type: "rank", kills: 0, ...(questId && questId !== "pest-control" ? { questId } : {}) } : { type };
  addTip(s, type);
  if (type !== "rank" && s.mode === "field" && s.zone === 0) s.monsters = spawnMonsters(0, s.active);
  return true;
}
export function cancelQuest(s: GameState) { s.active = null; }

export function rankUpReady(s: GameState): boolean {
  if (s.rank >= RANKS.length - 1) return false;
  const r = rankReq(s.rank);
  return s.rankProgress.quests >= r.quests && (!r.special || s.rankProgress.special) && (!r.exam || s.rankProgress.exam);
}
export function rankUp(s: GameState): GameEvent[] {
  if (!rankUpReady(s)) return [];
  s.rank += 1;
  s.rankProgress = { quests: 0, special: false, exam: false };
  const ev: GameEvent[] = [{ type: "rank_up", rank: RANKS[s.rank] }];
  addFunds(s, FUNDS_PER_QUEST.rankUp, ev);
  if (RANKS[s.rank] === SEAL_RANK && !s.sealed) { s.sealed = true; initAllies(s); ev.push({ type: "master_sealed" }); }
  return ev;
}

// ---- guild rebuild ----
// Guild funds are separate from player coins (decided). The guild takes a cut of finished quests.
function addFunds(s: GameState, base: number, ev: GameEvent[]) {
  const amount = hasStaff(s, "accountant") ? Math.ceil(base * ACCOUNTANT_MULT) : base;
  s.guildFunds += amount;
  ev.push({ type: "guild_funds", amount });
}
// Hiring opens after the attack (the master is sealed). Staff are paid from guild funds.
export function canHire(s: GameState, id: string): boolean {
  const st = STAFF.find((x) => x.id === id);
  return !!st && s.sealed && !s.staff.includes(id) && s.guildFunds >= st.cost;
}
export function hireStaff(s: GameState, id: string): GameEvent[] {
  if (!canHire(s, id)) return [];
  s.guildFunds -= STAFF.find((x) => x.id === id)!.cost;
  s.staff.push(id);
  if (id === "cook") { s.player.maxHp += COOK_MAX_HP; s.player.hp += COOK_MAX_HP; }
  return [{ type: "staff_hired", id }];
}
// Staff effects (Claude's DRAFT; see STAFF_EFFECTS in content.ts).
export const hasStaff = (s: GameState, id: string) => s.staff.includes(id);
export const rankQuestById = (id?: string) => RANK_QUESTS.find((q) => q.id === (id ?? "pest-control")) ?? RANK_QUESTS[0];
// The rank quest asked about, or else the active one, or else Pest Control.
export const activeRankQuest = (s: GameState) => rankQuestById(s.active?.type === "rank" ? s.active.questId : undefined);
export const rankQuestKills = (s: GameState, id?: string) => {
  const q = id ? rankQuestById(id) : activeRankQuest(s);
  return Math.max(1, q.kills - (hasStaff(s, "front-desk") ? FRONT_DESK_KILL_CUT : 0));
};
// Rank quests on the board: the ones whose zone you may enter.
export const availableRankQuests = (s: GameState) => RANK_QUESTS.filter((q) => canEnterZone(s, q.zone));
export const guildProgress = (s: GameState) => s.staff.length / STAFF.length;
// Allies start at the seal rank (the top 3 A-ranks are you and your 2 allies) and are ranked up with guild funds.
export function initAllies(s: GameState) {
  if (s.allies.length === 0) s.allies = ALLIES.map((a) => ({ id: a.id, rank: RANKS.indexOf(SEAL_RANK) }));
}
export function canAllyRankUp(s: GameState, id: string): boolean {
  const a = s.allies.find((x) => x.id === id);
  return !!a && s.sealed && a.rank < RANKS.length - 1 && s.guildFunds >= allyRankCost(a.rank + 1);
}
export function allyRankUp(s: GameState, id: string): GameEvent[] {
  if (!canAllyRankUp(s, id)) return [];
  const a = s.allies.find((x) => x.id === id)!;
  a.rank += 1;
  s.guildFunds -= allyRankCost(a.rank);
  return [{ type: "ally_rank_up", id, rank: RANKS[a.rank] }];
}
// Win condition (DRAFT): main character at the top rank, all staff hired, at least one merge done, and enough guild funds for the ritual.
// Samuel's "3 SSS members": the main character and both allies must be at the top rank.
export function winChecks(s: GameState): { label: string; ok: boolean }[] {
  return [
    { label: `Main character at Rank ${WIN_RANK}`, ok: RANKS[s.rank] === WIN_RANK },
    { label: `Both allies at Rank ${WIN_RANK}`, ok: s.allies.length === ALLIES.length && s.allies.every((a) => RANKS[a.rank] === WIN_RANK) },
    { label: "All staff hired", ok: s.staff.length === STAFF.length },
    { label: "At least one class merge done", ok: s.titles.some((t) => t.startsWith("merge-")) },
    { label: `Guild funds ${WIN_FUNDS} for the ritual (you have ${s.guildFunds})`, ok: s.guildFunds >= WIN_FUNDS },
  ];
}
export const canFreeMaster = (s: GameState) => s.sealed && !s.won && winChecks(s).every((c) => c.ok);
export function freeMaster(s: GameState): GameEvent[] {
  if (!canFreeMaster(s)) return [];
  s.guildFunds -= WIN_FUNDS;
  s.won = true;
  return [{ type: "master_freed" }];
}
// Placeholder healer effect: free full heal.
export function healAtGuild(s: GameState): boolean {
  if (!s.staff.includes(HEALER_ID)) return false;
  s.player.hp = s.player.maxHp;
  return true;
}

// ---- sealed master hologram ----
// Tips only exist once the master is sealed (he speaks through the hologram). Each tip is given once.
export function addTip(s: GameState, id: string): GameEvent[] {
  if (!s.sealed || !TIPS[id] || s.tips.includes(id)) return [];
  s.tips.push(id);
  return [{ type: "tip_added", id }];
}

// Merge preview for one mastery: at most 2 examples, then always "and more".
export function mergePreview(mastery: MasteryId): { examples: { other: MasteryId; note: string }[] } {
  const examples = MERGES.filter((m) => m.a === mastery || m.b === mastery)
    .slice(0, PREVIEW_MAX_EXAMPLES)
    .map((m) => ({ other: m.a === mastery ? m.b : m.a, note: m.note }));
  return { examples };
}

// ---- zones ----
export function canEnterZone(s: GameState, zone: number): boolean {
  const z = ZONES[zone];
  return !!z && s.rank >= RANKS.indexOf(z.minRank);
}
// Pick which field you enter next (from the guild hall). The east door leads there.
export function travel(s: GameState, zone: number): GameEvent[] {
  if (s.mode !== "hall" || !canEnterZone(s, zone) || zone === s.zone) return [];
  s.zone = zone;
  return [{ type: "zone_changed", zone }];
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
  if (s.mode === "field" && s.monsters.length === 0) s.monsters = spawnMonsters(s.zone, s.active);
}

// ---- Tamer pets (Slice 18, from the old design) ----
export const petById = (s: GameState, id: string) => s.pets.find((p) => p.id === id);
export const activePet = (s: GameState) => s.pets.find((p) => p.active) ?? null;
export const hasTamerWeapon = (s: GameState) => equippedWeapons(s).some(({ weapon }) => weapon.mastery === "tamer");
// A bred pet's species is its parents' species joined with "+".
export const speciesParts = (species: string) => species.split("+");
export const petName = (p: { species: string }) => speciesParts(p.species).map((x) => speciesById(x).name).join(" × ");
export const heartsOf = (p: Pet) => BOND_HEARTS.filter((n) => (p.bond ?? 0) >= n).length;
export const traitSlots = (p: Pet) => 1 + TRAIT_SLOT_HEARTS.filter((h) => heartsOf(p) >= h).length;
// Its species' own trait (a breed has each parent species'), plus learned ones.
export function knownTraits(p: Pet): string[] {
  const own = speciesParts(p.species).map((x) => SPECIES_TRAIT[x]).filter(Boolean);
  return [...new Set([...own, ...(p.learned ?? [])])].filter((t) => PET_TRAITS.some((x) => x.id === t));
}
// The traits switched on. A pet that never chose starts with its species' own.
export function activeTraits(p: Pet): string[] {
  const known = knownTraits(p);
  return (p.traits ?? known.slice(0, 1)).filter((t) => known.includes(t)).slice(0, traitSlots(p));
}
export function learnTrait(s: GameState, petId: string, traitId: string): string | null {
  const p = petById(s, petId);
  if (!p) return "No such pet.";
  if (!LEARNABLE_TRAITS.includes(traitId)) return "That trait can't be learned.";
  if (knownTraits(p).includes(traitId)) return "Your pet already knows that trait.";
  if (p.petPoints < TRAIT_COST) return `Learning a trait costs ${TRAIT_COST} pet points.`;
  p.petPoints -= TRAIT_COST;
  p.learned = [...(p.learned ?? []), traitId];
  return null;
}
// Switch a known trait on or off (only as many as the pet has slots).
export function toggleTrait(s: GameState, petId: string, traitId: string): string | null {
  const p = petById(s, petId);
  if (!p || !knownTraits(p).includes(traitId)) return "Your pet doesn't know that trait.";
  const on = activeTraits(p);
  if (on.includes(traitId)) { p.traits = on.filter((t) => t !== traitId); return null; }
  if (on.length >= traitSlots(p)) return `This pet has ${traitSlots(p)} trait slot${traitSlots(p) === 1 ? "" : "s"}.`;
  p.traits = [...on, traitId];
  return null;
}
// Bond hearts and traits lift the pet's numbers (past the cap, as in the old design).
export function petMult(p: Pet): { damage: number; speed: number; reach: number } {
  const t = activeTraits(p).map((id) => PET_TRAITS.find((x) => x.id === id)!);
  const sum = (k: "damage" | "speed" | "reach") => t.reduce((n, x) => n + (x[k] ?? 0), 0);
  return { damage: 1 + BOND_PER_HEART * heartsOf(p) + sum("damage"), speed: 1 + sum("speed"), reach: 1 + sum("reach") };
}
const round1 = (n: number) => Math.round(n * 10) / 10;
const petBase = (p: Pet) => p.base ?? speciesById(speciesParts(p.species)[0]).damage;
export const petCap = (p: Pet) => p.cap ?? speciesById(speciesParts(p.species)[0]).damage * PET_CAP_MULT;
// Damage grows 1 per 5 levels, up to PET_CAP_MULT times the species' own (PLACEHOLDER growth), then hearts and traits.
export function petDamage(p: Pet): number {
  return round1(Math.min(petCap(p), petBase(p) + Math.floor((p.level - 1) / 5)) * petMult(p).damage);
}
export const petBiteSeconds = (p: Pet) => Math.round((PET_ATTACK_SECONDS / petMult(p).speed) * 100) / 100;
export const petReach = (p: Pet) => PET_RANGE * petMult(p).reach;
function addBond(p: Pet, n: number, ev: GameEvent[]) {
  const before = heartsOf(p);
  p.bond = (p.bond ?? 0) + n;
  if (heartsOf(p) > before) ev.push({ type: "pet_heart", name: petName(p), hearts: heartsOf(p) });
}
// Breed two level 50 pets (Taming mastery 2). The parents stay; the baby mixes both.
export function canBreed(s: GameState, a: string, b: string): string | null {
  const pa = petById(s, a), pb = petById(s, b);
  if (!pa || !pb || a === b) return "Pick two different pets.";
  if (pa.level < BREED_LEVEL || pb.level < BREED_LEVEL) return `Both pets must be level ${BREED_LEVEL} to breed.`;
  if (s.masteries.tamer.level < BREED_TAMING_LEVEL) return `Breeding needs Tamer mastery level ${BREED_TAMING_LEVEL}.`;
  if (s.pets.length >= PET_LIMIT) return `You can keep ${PET_LIMIT} pets.`;
  return null;
}
export function breedPets(s: GameState, a: string, b: string): GameEvent[] {
  const why = canBreed(s, a, b);
  if (why) return [{ type: "tame_failed", reason: why }];
  const pa = petById(s, a)!, pb = petById(s, b)!;
  const species = [...new Set([...speciesParts(pa.species), ...speciesParts(pb.species)])].sort().join("+");
  const cap = Math.max(petCap(pa), petCap(pb));
  const baby: Pet = {
    id: `pet-${Date.now().toString(36)}-${s.pets.length}`, species, level: 1, exp: 0, petPoints: 0, kills: 0, active: false,
    base: Math.min(cap, round1((petDamage(pa) + petDamage(pb)) / 2)), cap,
    parents: [pa.species, pb.species],
    learned: [...new Set([...(pa.learned ?? []), ...(pb.learned ?? [])])],
  };
  s.pets.push(baby);
  return [{ type: "pet_bred", id: baby.id, name: petName(baby) }];
}
function tameConditionMet(s: GameState, m: Monster): boolean {
  switch (m.species ?? "slime") {
    case "slime": return !m.nonTamerHit;
    case "cave-bat": return s.mode === "field" && !s.player.onGround;
    case "mushroom": return (m.hitsOnPlayer ?? 0) >= 2;
    case "apple": return s.player.hp <= 3;
    default: return true;
  }
}
// The hidden condition text, or ??? until you have tamed that species once.
export function tameHint(s: GameState, species: string): string {
  return s.tamed.includes(species) ? TAME_CONDITIONS[species]?.text ?? "None" : "???";
}
// Try to tame the nearest weak monster. A tamed monster counts as a kill (you still get its rewards).
export function tryTame(s: GameState): GameEvent[] {
  const ev: GameEvent[] = [];
  const fail = (reason: string) => { ev.push({ type: "tame_failed", reason }); return ev; };
  if (s.mode !== "field") return fail("There is nothing to tame inside the guild.");
  if (!hasTamerWeapon(s)) return fail("You need a Tamer weapon equipped to tame.");
  if (s.pets.length >= PET_LIMIT) return fail(`You can keep ${PET_LIMIT} pets.`);
  const p = s.player;
  let best: Monster | null = null, bestD = Infinity;
  for (const m of s.monsters) {
    if (m.hp <= 0 || (m.kind ?? "normal") !== "normal") continue;
    const d = dist(m, p);
    if (d <= TAME_REACH + MW && d < bestD) { best = m; bestD = d; }
  }
  if (!best) return fail("Stand next to a monster to tame it.");
  const max = best.maxHp ?? best.hp;
  if (best.hp > max * TAME_HP_SHARE) return fail("It is too strong. Wear it down below 30% HP first.");
  const species = best.species ?? "slime";
  if (!tameConditionMet(s, best)) return fail(`It won't come with you. ${s.tamed.includes(species) ? TAME_CONDITIONS[species]?.text + "." : "Maybe there is a trick to it."}`);
  const name = speciesById(species).name;
  const pet: Pet = { id: `pet-${Date.now().toString(36)}-${s.pets.length}`, species, level: 1, exp: 0, petPoints: 0, kills: 0, active: false };
  s.pets.push(pet);
  if (!s.tamed.includes(species)) s.tamed.push(species);
  if (!activePet(s)) pet.active = true;
  best.hp = 0;
  ev.push({ type: "pet_tamed", id: pet.id, name });
  seasonCount(s, "tames", ev);
  settle(s, ev);
  return ev;
}
// One pet out at a time. Pass null to call it back.
export function setPetOut(s: GameState, id: string | null): boolean {
  if (id && !petById(s, id)) return false;
  for (const p of s.pets) p.active = p.id === id;
  s.petPos = undefined;
  return true;
}
// Follow the player and bite the nearest monster in range once a second.
function stepPet(s: GameState, dt: number, ev: GameEvent[]) {
  const pet = activePet(s);
  if (!pet) return;
  const p = s.player;
  const want = { x: p.x - (p.facing.x >= 0 ? 22 : -22), y: s.mode === "field" ? p.y + PH - MH : p.y + 14 };
  const pos = s.petPos ?? { ...want };
  const d = Math.hypot(want.x - pos.x, want.y - pos.y);
  if (d > 2) { const k = Math.min(1, (SPEED * 1.2 * dt) / d); pos.x += (want.x - pos.x) * k; pos.y += (want.y - pos.y) * k; }
  s.petPos = pos;
  pet.outSecs = (pet.outSecs ?? 0) + dt;
  const every = BOND_GAIN.outMinutes * 60;
  if (pet.outSecs >= every) { const n = Math.floor(pet.outSecs / every); pet.outSecs -= n * every; addBond(pet, n, ev); }
  s.petCd = Math.max(0, (s.petCd ?? 0) - dt);
  if (s.petCd > 0) return;
  let target: Monster | null = null, bestD = Infinity;
  for (const m of s.monsters) {
    if (m.hp <= 0) continue;
    const md = Math.hypot(m.x - pos.x, m.y - pos.y);
    if (md <= petReach(pet) && md < bestD) { target = m; bestD = md; }
  }
  if (!target) return;
  target.hp -= petDamage(pet);
  s.petCd = PET_ATTACK_SECONDS / petMult(pet).speed;
}
// Kills while a pet is out give it EXP and pet points.
function petGain(s: GameState, exp: number, boss: boolean, ev: GameEvent[]) {
  const pet = activePet(s);
  if (!pet) return;
  pet.kills += 1;
  pet.petPoints += boss ? PET_POINTS.boss : PET_POINTS.kill;
  addBond(pet, boss ? BOND_GAIN.boss : BOND_GAIN.kill, ev);
  if (pet.level >= PET_LEVEL_CAP) return;
  pet.exp += exp;
  while (pet.level < PET_LEVEL_CAP && pet.exp >= petExpNeeded(pet.level)) {
    pet.exp -= petExpNeeded(pet.level);
    pet.level += 1;
    ev.push({ type: "pet_level_up", name: petName(pet), level: pet.level });
  }
  if (pet.level >= PET_LEVEL_CAP) pet.exp = 0;
}

// ---- seasonal titles (Slice 20) ----
// Clock source (tests can swap it).
let clock: () => number = Date.now;
export function setClock(f: () => number) { clock = f; }
// Seasons are 3 months, by UTC: 2026-S4 is October to December 2026.
export function seasonIdAt(ms: number): string {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-S${Math.floor(d.getUTCMonth() / SEASON_MONTHS) + 1}`;
}
export const currentSeasonId = () => seasonIdAt(clock());
export const seasonLabel = (id: string) => id.replace("-S", " season ");
export const newSeason = (id = currentSeasonId()): SeasonProgress => ({ id, kills: 0, tames: 0, quests: 0, earned: [] });
export const seasonTitleId = (base: string, season: string) => `${base}@${season}`;
// A new season starts fresh. Titles earned last season but never claimed are gone (the season ended).
export function rollSeason(s: GameState) {
  const now = currentSeasonId();
  if (!s.season || s.season.id !== now) s.season = newSeason(now);
}
function seasonCount(s: GameState, stat: SeasonStat, ev: GameEvent[]) {
  rollSeason(s);
  s.season[stat] += 1;
  for (const t of SEASONAL_TITLES) {
    if (t.stat !== stat || s.season[stat] < t.goal) continue;
    if (s.season.earned.includes(t.id) || s.titles.includes(seasonTitleId(t.id, s.season.id))) continue;
    s.season.earned.push(t.id);
    ev.push({ type: "seasonal_earned", id: t.id });
  }
}
export type ClaimResult = "claimed" | "already" | "full" | "ended" | "unknown" | "signin" | "nosave" | "notyet" | "flagged";
// Apply the server's answer to a claim. Returns what to tell the player.
export function applySeasonClaim(s: GameState, base: string, result: ClaimResult, remaining: number | null): string {
  const t = SEASONAL_TITLES.find((x) => x.id === base);
  const name = t?.name ?? base;
  const drop = () => { s.season.earned = s.season.earned.filter((x) => x !== base); };
  if (result === "claimed" || result === "already") {
    const id = seasonTitleId(base, s.season.id);
    if (!s.titles.includes(id)) s.titles.push(id);
    drop();
    return result === "claimed" ? `Claimed ${name}! ${remaining ?? 0} chances left for other players this season.` : `${name} is already yours.`;
  }
  if (result === "full") { drop(); return `Sorry, ${name} is fully claimed this season.`; }
  if (result === "ended" || result === "unknown") { drop(); return `${name} can't be claimed any more: the season ended.`; }
  // slice 28: the server checks the online save for believable progress; the title stays ready to claim
  if (result === "nosave") return `Your online save has not arrived yet, so ${name} can't be checked. Try again in a moment.`;
  if (result === "notyet") return `The server doesn't see ${name}'s goal met in your online save yet (${t?.how ?? "keep playing"}). Keep playing and try again.`;
  if (result === "flagged") return `The server can't accept ${name}: your progress this season grew faster than the game allows.`;
  return "Sign in to claim seasonal titles.";
}

// ---- professions (slice 22) ----
// Design doc 7.2: four jobs that earn coins without fighting. Each has its own level; a shift pays coins and 1 job EXP,
// then the job rests for its cooldown (real time). The Property Seller also buys homes that pay rent and flips them.
export const newProfessions = (): Record<ProfessionId, ProfessionState> =>
  Object.fromEntries(PROFESSIONS.map((p) => [p.id, { level: 1, xp: 0, readyAt: 0 }])) as Record<ProfessionId, ProfessionState>;
const profBonus = (s: GameState, id: ProfessionId) => 1 + PROF_BONUS_PER_LEVEL * (s.professions[id].level - 1);
export const profPay = (s: GameState, id: ProfessionId) => Math.round(PROFESSIONS.find((p) => p.id === id)!.coins * profBonus(s, id));
export const profWait = (s: GameState, id: ProfessionId) => Math.max(0, Math.ceil((s.professions[id].readyAt - clock()) / 1000));

function profXp(s: GameState, id: ProfessionId, amount: number, ev: GameEvent[]) {
  const st = s.professions[id];
  if (st.level >= PROF_CAP) return;
  st.xp += amount;
  while (st.level < PROF_CAP && st.xp >= profXpNeeded(st.level)) {
    st.xp -= profXpNeeded(st.level); st.level += 1;
    ev.push({ type: "prof_level_up", id, level: st.level });
  }
  if (st.level >= PROF_CAP) st.xp = 0;
}

// Work one shift. Returns no events while the job is resting.
export function workShift(s: GameState, id: ProfessionId): GameEvent[] {
  const ev: GameEvent[] = [];
  const prof = PROFESSIONS.find((p) => p.id === id);
  if (!prof || profWait(s, id) > 0) return ev;
  let coins = profPay(s, id) + (s.equippedTitle === "hidden-bought-and-paid-for" ? BOUGHT_TITLE_COINS : 0), note = "";
  if (id === "merchant") {
    const r = rand();
    if (r < MERCHANT_ROLL.double) { coins *= 2; note = "A noble overpaid. Double coins!"; }
    else if (r < MERCHANT_ROLL.double + MERCHANT_ROLL.half) { coins = Math.max(1, Math.floor(coins / 2)); note = "A goblin out-haggled you. Half coins."; }
  }
  if (id === "cook") {
    const before = s.player.hp;
    s.player.hp = Math.min(s.player.maxHp, s.player.hp + COOK_HEAL);
    note = s.player.hp > before ? `You ate a bowl (+${s.player.hp - before} HP).` : "You ate a bowl. Still full.";
  }
  s.player.coins += coins;
  s.professions[id].readyAt = clock() + prof.seconds * 1000;
  ev.push({ type: "prof_work", id, coins, note });
  profXp(s, id, 1, ev);
  return ev;
}

const rentRate = (s: GameState, propId: string) => PROPERTIES.find((p) => p.id === propId)!.rentPerHour * profBonus(s, "property");
// Rent waiting to be collected, capped at RENT_CAP_HOURS per property.
export function rentDue(s: GameState): number {
  let total = 0;
  for (const [id, own] of Object.entries(s.properties)) {
    const hours = Math.min(RENT_CAP_HOURS, Math.max(0, clock() - own.rentFrom) / 3_600_000);
    total += rentRate(s, id) * hours;
  }
  return Math.floor(total);
}
export function collectRent(s: GameState): GameEvent[] {
  const coins = rentDue(s);
  if (coins <= 0) return [];
  const ev: GameEvent[] = [];
  s.player.coins += coins;
  for (const own of Object.values(s.properties)) own.rentFrom = clock();
  ev.push({ type: "rent_collected", coins });
  profXp(s, "property", 1, ev);
  return ev;
}
export const flipPrice = (s: GameState, propId: string) => Math.round(PROPERTIES.find((p) => p.id === propId)!.cost * (1 + FLIP_PROFIT * s.professions.property.level));
export function buyProperty(s: GameState, propId: string): GameEvent[] {
  const pr = PROPERTIES.find((p) => p.id === propId);
  if (!pr || s.properties[propId] || s.player.coins < pr.cost) return [];
  s.player.coins -= pr.cost;
  s.properties[propId] = { rentFrom: clock() };
  const ev: GameEvent[] = [{ type: "property_bought", id: propId }];
  profXp(s, "property", 3, ev);
  return ev;
}
// Selling collects that home's rent too, then pays the flip price.
export function sellProperty(s: GameState, propId: string): GameEvent[] {
  const own = s.properties[propId];
  if (!own) return [];
  const rent = Math.floor(rentRate(s, propId) * Math.min(RENT_CAP_HOURS, Math.max(0, clock() - own.rentFrom) / 3_600_000));
  const coins = flipPrice(s, propId) + rent;
  s.player.coins += coins;
  delete s.properties[propId];
  const ev: GameEvent[] = [{ type: "property_sold", id: propId, coins }];
  profXp(s, "property", 3, ev);
  return ev;
}

// ---- rank bribery (slice 23) ----
const earnTitle = (s: GameState, id: string, ev: GameEvent[]) => { if (!s.titles.includes(id)) { s.titles.push(id); ev.push({ type: "title_earned", id }); } };
export const bribePrice = (s: GameState) => Math.round(bribeCost(s.rank) * (s.equippedTitle === "hidden-caught-red-handed" ? 1 - BRIBE_DISCOUNT : 1));
export const canBribe = (s: GameState) => s.rank < RANKS.length - 1 && !rankUpReady(s) && !s.active && s.player.coins >= bribePrice(s);
// Pay the clerk. Caught: the coins are gone and the rank stays. Not caught: the rank-up happens right away.
export function bribe(s: GameState): GameEvent[] {
  if (!canBribe(s)) return [];
  const ev: GameEvent[] = [];
  const price = bribePrice(s);
  s.player.coins -= price;
  if (rand() < BRIBE_CAUGHT_CHANCE) {
    ev.push({ type: "bribe_caught", coins: price });
    earnTitle(s, "hidden-caught-red-handed", ev);
    return ev;
  }
  const r = rankReq(s.rank);
  s.rankProgress = { quests: r.quests, special: true, exam: true };
  ev.push(...rankUp(s));
  earnTitle(s, "hidden-bought-and-paid-for", ev);
  return ev;
}

// ---- bosses and boss eggs (slice 24) ----
export function spawnBoss(s: GameState, ev: GameEvent[]) {
  const b = bossOfZone(s.zone), z = ZONES[s.zone] ?? ZONES[0];
  const hp = Math.round(MONSTER.hp * z.hpMult * b.hpMult);
  const x = Math.min(FIELD_PX_W - 3 * FTILE, Math.max(s.player.x + 220, 12 * FTILE));
  s.monsters.push({ x, y: GROUND_TOP - MH * BOSS_SCALE, hp, maxHp: hp, kind: "boss", hitCd: 0, dir: -1, species: b.id, atkCd: BOSS_STOMP_SECONDS });
  s.bossTimer = 0;
  ev.push({ type: "boss_appeared", name: b.name });
}
function bossKillCheck(s: GameState, dm: Monster, ev: GameEvent[]) {
  if (dm.kind === "boss") {
    const b = bossOfZone(s.zone);
    ev.push({ type: "boss_defeated", name: b.name });
    if ((s.bossTimer ?? Infinity) <= BOSS_EGG_SECONDS && !s.eggsGot.includes(b.id)) {
      s.eggsGot.push(b.id); s.eggs.push({ boss: b.id, carried: 0 });
      ev.push({ type: "egg_found", name: b.egg });
    }
    s.fieldKills = 0; s.bossTimer = undefined;
    return;
  }
  if (s.mode !== "field" || s.monsters.some((m) => m.kind === "boss" && m.hp > 0)) return;
  s.fieldKills = (s.fieldKills ?? 0) + 1;
  if (s.fieldKills >= BOSS_SUMMON_KILLS) { s.fieldKills = 0; spawnBoss(s, ev); }
}
// Every few seconds the boss stomps. It hurts if you are on the ground nearby; jump to dodge.
function bossStomp(s: GameState, m: Monster, dt: number, ev: GameEvent[]) {
  m.atkCd = Math.max(0, (m.atkCd ?? BOSS_STOMP_SECONDS) - dt);
  const p = s.player;
  if (m.atkCd > 0 || Math.abs(p.x - m.x) > BOSS_STOMP_RANGE) return;
  m.atkCd = BOSS_STOMP_SECONDS;
  const hit = !!p.onGround && p.invuln === 0;
  if (hit) { p.hp -= speciesOf(m).damage; p.invuln = 0.6; s.stats.lastHitBy = m.species ?? null; }
  ev.push({ type: "boss_stomp", hit });
}
// Eggs count time only while you are in their boss's field. They hatch once your Tamer mastery is high enough.
function carryEggs(s: GameState, dt: number, ev: GameEvent[]) {
  for (const egg of [...s.eggs]) {
    const b = BOSSES.find((x) => x.id === egg.boss);
    if (!b || b.zone !== s.zone) continue;
    egg.carried = Math.min(EGG_HATCH_SECONDS, egg.carried + dt);
    if (egg.carried < EGG_HATCH_SECONDS || s.masteries.tamer.level < EGG_TAMING_LEVEL || s.pets.length >= PET_LIMIT) continue;
    s.eggs = s.eggs.filter((e) => e !== egg);
    const pet: Pet = { id: `pet-${Date.now().toString(36)}-${s.pets.length}`, species: b.id, level: 1, exp: 0, petPoints: 0, kills: 0, active: false, base: b.damage, cap: b.damage * PET_CAP_MULT };
    s.pets.push(pet);
    if (!activePet(s)) pet.active = true;
    ev.push({ type: "egg_hatched", name: b.name });
  }
}
export const eggHatchNote = (s: GameState, egg: { boss: string; carried: number }) => {
  const b = BOSSES.find((x) => x.id === egg.boss)!;
  const zone = ZONES[b.zone]?.name ?? "its field";
  if (egg.carried >= EGG_HATCH_SECONDS) return `Ready to hatch once your Tamer mastery is level ${EGG_TAMING_LEVEL} and you have room for a pet. Visit ${zone}.`;
  return `Carry it through ${zone}: ${Math.floor(egg.carried / 60)} of ${EGG_HATCH_SECONDS / 60} minutes.`;
};
