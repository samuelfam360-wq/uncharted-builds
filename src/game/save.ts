import { newMasteries, newState, type GameState } from "./engine";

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
  if (out.flags.weaponId && !out.flags.weaponId.startsWith("junk-")) out.flags.weaponId = null;
  return out;
}

export function saveState(s: GameState): void {
  try { store()?.setItem(SAVE_KEY, JSON.stringify(s)); } catch { /* storage full or blocked */ }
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
