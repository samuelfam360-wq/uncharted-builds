import { SKILLS } from "./content";
import { unstickPlayer, newProfessions, combinedSkillName, rollSeason, newSeason, initAllies, newMasteries, newState, newStats, type GameState } from "./engine";

const SAVE_KEY = "gm-save-v1";
const LOG_KEY = "gm-log-v1";
const LOG_CAP = 1000;

export type LogEntry = { t: number; type: string; data?: Record<string, unknown> };

function store(): Storage | null {
  try { return typeof window === "undefined" ? null : window.localStorage; } catch { return null; }
}

export function loadState(): GameState {
  const raw = store()?.getItem(SAVE_KEY);
  if (!raw) return newState();
  try {
    return migrate(JSON.parse(raw));
  } catch { return newState(); }
}

// Older saves (slice 1) get the new fields; old junk weapon ids map to the new pile.
export function migrate(raw: unknown): GameState {
  const s = raw as Omit<Partial<GameState>, "version"> & { version?: number };
  if (!s || (s.version !== 1 && s.version !== 2) || !s.player || !s.flags) return newState();
  const base = newState();
  const out = { ...base, ...s, version: 2 } as GameState;
  out.masteries = { ...newMasteries(), ...(s.masteries ?? {}) };
  out.titles = s.titles ?? [];
  out.equippedTitle = s.equippedTitle ?? null;
  const old = s.flags as { weaponId?: string | null } | undefined;
  out.weaponSlots = [...(s.weaponSlots ?? [null, null, null, null])];
  while (out.weaponSlots.length < 4) out.weaponSlots.push(null);
  if (!s.weaponSlots && old?.weaponId?.startsWith("junk-")) out.weaponSlots[0] = old.weaponId; // slice 1 and 2 saves had one weapon
  delete (out.flags as { weaponId?: unknown }).weaponId;
  out.skills = s.skills ?? {};
  // saves from before skills existed: unlock the skill of every mastery already at the unlock level
  for (const sk of SKILLS) if (out.masteries[sk.mastery].level >= sk.unlockAt && !out.skills[sk.id]) out.skills[sk.id] = { level: 1, xp: 0 };
  // combined skill names follow their parts (slice 21 renamed the skills and dropped the placeholder name)
  out.combined = (s.combined ?? []).map((c) => ({ ...c, name: combinedSkillName(c.parts) }));
  out.skillCds = {};
  out.zone = s.zone ?? 0;
  out.rank = s.rank ?? 0;
  out.rankProgress = s.rankProgress ?? { quests: 0, special: false, exam: false };
  out.active = s.active ?? null;
  out.sealed = s.sealed ?? false;
  out.staff = s.staff ?? [];
  out.tips = s.tips ?? [];
  out.stats = { ...newStats(), ...(s.stats ?? {}) };
  out.guildFunds = s.guildFunds ?? 0;
  out.won = s.won ?? false;
  out.allies = s.allies ?? [];
  if (out.sealed) initAllies(out); // old sealed saves get their allies at the seal rank
  out.mode = s.mode === "field" ? "field" : "hall";
  out.shots = []; // shots in flight are not kept
  out.pets = (s.pets ?? []).map((p) => ({ ...p }));
  out.tamed = s.tamed ?? [];
  out.eggs = (s.eggs ?? []).map((e) => ({ ...e }));
  out.eggsGot = s.eggsGot ?? [];
  out.fieldKills = 0; out.bossTimer = undefined; out.partyMult = undefined;
  const profs = newProfessions();
  for (const id of Object.keys(profs) as (keyof typeof profs)[]) if (s.professions?.[id]) profs[id] = { ...profs[id], ...s.professions[id] };
  out.professions = profs;
  out.properties = Object.fromEntries(Object.entries(s.properties ?? {}).map(([k, v]) => [k, { ...v }]));
  out.season = s.season ? { ...newSeason(s.season.id), ...s.season, earned: [...(s.season.earned ?? [])] } : newSeason();
  rollSeason(out);
  if (out.pets.filter((p) => p.active).length > 1) out.pets.forEach((p, i) => { p.active = i === out.pets.findIndex((x) => x.active); });
  delete out.petPos; delete out.petCd;
  out.monsters = (out.mode === "field" ? s.monsters ?? [] : []).map((m) => ({ ...m, kind: m.kind ?? "normal", maxHp: m.maxHp ?? Math.max(m.hp, 1) }));
  out.player.cds = [0, 0, 0, 0];
  out.player.flashRange = 0;
  delete (out.player as { atkCd?: unknown }).atkCd;
  unstickPlayer(out); // slice 27: never load inside the floor
  return out;
}

const SAVED_AT_KEY = "gm-saved-at-v1";
// Strip what never needs saving (shots in flight hold monster references).
export const saveJson = (s: GameState) => JSON.stringify({ ...s, shots: [], petPos: undefined, petCd: undefined, fieldKills: undefined, bossTimer: undefined, partyMult: undefined });

export function saveState(s: GameState): void {
  try { const st = store(); st?.setItem(SAVE_KEY, saveJson(s)); st?.setItem(SAVED_AT_KEY, String(Date.now())); } catch { /* storage full or blocked */ }
}

export function localSavedAt(): number | null {
  const v = Number(store()?.getItem(SAVED_AT_KEY));
  return Number.isFinite(v) && v > 0 ? v : null;
}

export function resetSave(): void {
  store()?.removeItem(SAVE_KEY);
}

// Player action log, kept on the device. A daily report reads this later (once online sync exists).
export function logAction(type: string, data?: Record<string, unknown>): void {
  const st = store();
  if (!st) return;
  try {
    const list: LogEntry[] = JSON.parse(st.getItem(LOG_KEY) ?? "[]");
    list.push({ t: Date.now(), type, data });
    st.setItem(LOG_KEY, JSON.stringify(list.slice(-LOG_CAP)));
  } catch { /* ignore */ }
}

export function readLog(): LogEntry[] {
  try { return JSON.parse(store()?.getItem(LOG_KEY) ?? "[]"); } catch { return []; }
}
