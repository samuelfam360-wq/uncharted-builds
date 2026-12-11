// Slice 30: co-op. Players who join the same room see each other in the guild hall and the fields,
// and fighting near a partner gives a party bonus. Uses Supabase Realtime broadcast (free tier), no new tables.
// Monsters stay per player for now: each player fights their own copy of the field.

export type Peer = { id: string; name: string; x: number; y: number; zone: number; mode: "hall" | "field"; face: number; cls: string; atk: boolean; at: number };
export type PeerMsg = Omit<Peer, "at">;

export const COOP_SEND_MS = 100;        // position updates 10 times a second
export const COOP_STALE_MS = 4000;      // a partner silent this long is dropped
export const PARTY_RANGE = 320;         // partners this close (same field) count for the bonus
export const PARTY_BONUS = 0.1;         // +10% EXP and coins per kill with a partner nearby [DRAFT]
export const MAX_ROOM = 2;              // two players per room for now
export const NAME_MAX = 16;

/** Room codes are short, letters and digits only, upper case. Empty means the open room. */
export function roomCode(raw: string): string {
  const c = raw.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
  return c || "OPEN";
}
export const channelName = (code: string) => `rank-f-rising:${roomCode(code)}`;

/** Player names are cleaned before they are sent or shown. */
export function cleanName(raw: string): string {
  const n = raw.replace(/[^\p{L}\p{N} _'-]/gu, "").replace(/\s+/g, " ").trim().slice(0, NAME_MAX);
  return n || "Adventurer";
}

/** Accept only well-formed messages from other players. */
export function parsePeer(raw: unknown, selfId: string, now: number): Peer | null {
  const m = raw as Partial<PeerMsg> | null;
  if (!m || typeof m.id !== "string" || m.id === selfId || m.id.length > 40) return null;
  const num = (v: unknown) => typeof v === "number" && Number.isFinite(v);
  if (!num(m.x) || !num(m.y) || !num(m.zone) || !num(m.face)) return null;
  if (m.mode !== "hall" && m.mode !== "field") return null;
  return { id: m.id, name: cleanName(String(m.name ?? "")), x: m.x!, y: m.y!, zone: Math.max(0, Math.min(2, Math.round(m.zone!))), mode: m.mode, face: m.face! < 0 ? -1 : 1, cls: typeof m.cls === "string" && /^[a-z-]{1,20}$/.test(m.cls) ? m.cls : "none", atk: !!m.atk, at: now };
}

/** Partners still sending, oldest first; at most MAX_ROOM - 1 are kept. */
export function livePeers(peers: Map<string, Peer>, now: number): Peer[] {
  for (const [id, p] of peers) if (now - p.at > COOP_STALE_MS) peers.delete(id);
  return [...peers.values()].sort((a, b) => a.at - b.at).slice(0, MAX_ROOM - 1);
}

/** Partners in the same place as you (same hall, or same field). */
export const samePlace = (p: Peer, mode: "hall" | "field", zone: number) => p.mode === mode && p.zone === zone;

/** The party bonus multiplier for a kill at x in this field. */
export function partyMult(peers: Peer[], mode: "hall" | "field", zone: number, x: number): number {
  return peers.some((p) => mode === "field" && samePlace(p, mode, zone) && Math.abs(p.x - x) <= PARTY_RANGE) ? 1 + PARTY_BONUS : 1;
}
