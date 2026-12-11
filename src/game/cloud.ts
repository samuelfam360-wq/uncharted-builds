// Slice 16: online save. Offline-first: the game always saves on this device; when the player is signed in
// (Supabase email link), the save is also kept online in public.guild_master_saves (one row per player).
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { RANKS, SEASON_CAP } from "./content";
import type { ClaimResult, GameState } from "./engine";

// Public values (safe in the browser; row level security keeps each save private to its player).
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://bpoggxfyxmcaygjhnbfw.supabase.co";
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "sb_publishable_2amHyTOD0JjnzH-tzFKCgA_o6HsEwBM";
const TABLE = "guild_master_saves";

let client: SupabaseClient | null = null;
export function cloud(): SupabaseClient | null {
  if (typeof window === "undefined") return null;
  if (!client) client = createClient(URL, KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "implicit" } });
  return client;
}

export type CloudSave = { save: GameState; savedAt: number };

export async function sendSignInLink(email: string): Promise<string | null> {
  const c = cloud();
  if (!c) return "Not available here.";
  const { error } = await c.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: window.location.origin + window.location.pathname } });
  return error ? error.message : null;
}

export async function signOut(): Promise<void> { await cloud()?.auth.signOut(); }

export async function fetchCloudSave(userId: string): Promise<CloudSave | null> {
  const c = cloud();
  if (!c) return null;
  const { data, error } = await c.from(TABLE).select("save, saved_at").eq("user_id", userId).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? { save: data.save as GameState, savedAt: Date.parse(data.saved_at) } : null;
}

export async function pushCloudSave(userId: string, s: GameState, savedAt: number): Promise<void> {
  const c = cloud();
  if (!c) return;
  const { error } = await c.from(TABLE).upsert({ user_id: userId, save: s, saved_at: new Date(savedAt).toISOString() });
  if (error) throw new Error(error.message);
}

// ---- Slice 20: seasonal title claims (first 1,000 players per title per season, checked on the server) ----
export async function claimSeasonalTitle(season: string, title: string): Promise<{ result: ClaimResult; remaining: number | null }> {
  const c = cloud();
  if (!c) return { result: "signin", remaining: null };
  const { data, error } = await c.rpc("claim_seasonal_title", { p_season: season, p_title: title });
  if (error) throw new Error(error.message);
  const row = (Array.isArray(data) ? data[0] : data) as { result: ClaimResult; remaining: number | null } | undefined;
  return row ?? { result: "unknown", remaining: null };
}

// How many players claimed each seasonal title this season.
export async function fetchSeasonCounts(season: string): Promise<Record<string, number>> {
  const c = cloud();
  if (!c) return {};
  const { data, error } = await c.rpc("seasonal_title_counts", { p_season: season });
  if (error) throw new Error(error.message);
  return Object.fromEntries(((data ?? []) as { title_id: string; claimed: number }[]).map((r) => [r.title_id, Number(r.claimed)]));
}
export const chancesLeft = (counts: Record<string, number>, title: string) => Math.max(0, SEASON_CAP - (counts[title] ?? 0));

// ---- pure helpers (tested) ----

// Which save to suggest after sign-in. Equal content needs no choice.
export function compareSaves(localJson: string, localAt: number, cloudSave: CloudSave | null): "upload" | "same" | "choose" {
  if (!cloudSave) return "upload";
  if (JSON.stringify(cloudSave.save) === localJson) return "same";
  return "choose";
}

export const saveSummary = (s: GameState, at: number | null) =>
  `Lv ${s.player.level}, Rank ${RANKS[s.rank] ?? "F"}, ${s.player.coins} coins${at ? `, saved ${new Date(at).toLocaleString()}` : ""}`;

// Upload only when the save changed since the last upload.
export const needsPush = (lastPushed: string | null, current: string) => lastPushed !== current;
