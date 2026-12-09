// Side-scrolling fields (MapleStory style). Layouts are PLACEHOLDERS. Units are pixels, y grows downward.
export const FTILE = 32;
export const FIELD_H = 15;
export const FIELD_W = 40;
export const PW = 8, PH = 12; // player half width / half height
export const MW = 10, MH = 10; // monster half width / half height
export const GRAVITY = 900;
export const JUMP_V = 380; // reaches about 80px: two tiles
export const FIELD_SPEED = 110;
export const MAX_FALL = 600;

// '#' solid, '-' one-way platform (jump up through it, land on top), '.' air.
function build(platforms: [number, number, number][]): string[] {
  const rows = Array.from({ length: FIELD_H }, () => ".".repeat(FIELD_W).split(""));
  for (const r of [13, 14]) rows[r] = "#".repeat(FIELD_W).split("");
  for (const [r, a, b] of platforms) for (let c = a; c <= b; c++) rows[r][c] = "-";
  return rows.map((r) => r.join(""));
}

// One level per zone. Platforms are 2 rows apart so a jump reaches them.
export const FIELDS: string[][] = [
  build([[11, 6, 11], [11, 24, 30], [9, 14, 20], [9, 33, 38]]),
  build([[11, 4, 9], [11, 15, 19], [11, 27, 32], [9, 8, 13], [9, 22, 26], [9, 34, 38], [7, 15, 20]]),
  build([[11, 3, 8], [11, 12, 16], [11, 21, 25], [11, 31, 36], [9, 6, 11], [9, 18, 23], [9, 29, 34], [7, 10, 15], [7, 25, 30], [5, 17, 22]]),
];
export const FIELD_PX_W = FIELD_W * FTILE;

// Spawn columns on the ground (ground top is row 13) for normal monsters. Special and exam monsters stand at SPECIAL_COL.
export const SPAWN_COLS = [[20], [16, 28], [12, 22, 32]];
export const SPECIAL_COL = 30;
export const GROUND_TOP = 13 * FTILE;
export const FIELD_START = { x: 2.5 * FTILE, y: GROUND_TOP - PH };

export function fieldTile(zone: number, c: number, r: number): string {
  if (c >= FIELD_W) return "#"; // right edge is a wall; the left edge is the way back to the guild
  if (c < 0 || r < 0) return ".";
  if (r >= FIELD_H) return ".";
  return (FIELDS[zone] ?? FIELDS[0])[r][c];
}
export const tileAtPx = (zone: number, x: number, y: number) => fieldTile(zone, Math.floor(x / FTILE), Math.floor(y / FTILE));
export const isFloor = (ch: string) => ch === "#" || ch === "-";
