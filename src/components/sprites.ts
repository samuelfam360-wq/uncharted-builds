// Simple pixel placeholder art drawn in code (no image files). Graphics are temporary; real art comes later.
type Ctx = CanvasRenderingContext2D;
const px = (ctx: Ctx, color: string, x: number, y: number, w: number, h: number) => { ctx.fillStyle = color; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
const hash = (c: number, r: number) => ((c * 73856093) ^ (r * 19349663)) >>> 0;

export function drawTile(ctx: Ctx, ch: string, c: number, r: number, T: number, sealedOpen: boolean) {
  const x = c * T, y = r * T, h = hash(c, r);
  if (ch === "#") { // stone wall with brick lines
    px(ctx, "#4a4f5c", x, y, T, T);
    px(ctx, "#3a3f4b", x, y + 10, T, 2); px(ctx, "#3a3f4b", x, y + 22, T, 2);
    px(ctx, "#3a3f4b", x + (r % 2 ? 8 : 20), y, 2, 10); px(ctx, "#3a3f4b", x + (r % 2 ? 22 : 10), y + 12, 2, 10);
    px(ctx, "#5a5f6c", x, y, T, 2);
    return;
  }
  if (ch === "g") { // grass with tufts
    px(ctx, "#2f6a3a", x, y, T, T);
    px(ctx, "#3a7d45", x + (h % 20), y + ((h >> 4) % 20), 3, 5);
    px(ctx, "#276232", x + ((h >> 8) % 24), y + ((h >> 12) % 24), 3, 4);
    px(ctx, "#3a7d45", x + ((h >> 16) % 22), y + ((h >> 3) % 22), 2, 4);
    return;
  }
  // floor (wood planks inside, dirt outside handled by same colour family)
  px(ctx, "#6a5238", x, y, T, T);
  px(ctx, "#5a4430", x, y + 15, T, 2); px(ctx, "#5a4430", x + (h % 2 ? 10 : 22), y, 2, 15); px(ctx, "#5a4430", x + (h % 2 ? 22 : 10), y + 17, 2, 15);
  if (ch === "+") { px(ctx, "#7a5c2e", x, y, T, T); px(ctx, "#5a4020", x + 4, y + 2, 4, 28); px(ctx, "#5a4020", x + 24, y + 2, 4, 28); } // doorway
  if (ch === "E") { // door to the field
    px(ctx, "#3a3f4b", x, y, T, T); px(ctx, "#6a4420", x + 6, y + 2, 22, 28); px(ctx, "#8a5a2a", x + 9, y + 5, 16, 24); px(ctx, "#ffd84a", x + 21, y + 17, 3, 3); px(ctx, "#6ac84a", x + 12, y + 8, 6, 4);
  }
  if (ch === "D") { // registration desk
    px(ctx, "#8a5a2a", x + 2, y + 8, 28, 18); px(ctx, "#a8743a", x + 2, y + 8, 28, 4); px(ctx, "#fff", x + 8, y + 12, 8, 6); px(ctx, "#3a2a18", x + 2, y + 26, 28, 2);
  } else if (ch === "T") { // aptitude test: crystal ball on a stand
    px(ctx, "#4a3a6a", x + 10, y + 22, 12, 6); px(ctx, "#6a8ae0", x + 8, y + 8, 16, 14); px(ctx, "#9ab8ff", x + 11, y + 10, 5, 5);
  } else if (ch === "P") { // junk weapon pile
    px(ctx, "#7a5a4a", x + 4, y + 20, 24, 8); px(ctx, "#aab", x + 8, y + 4, 3, 20); px(ctx, "#bbc", x + 16, y + 8, 3, 16); px(ctx, "#876", x + 22, y + 6, 4, 18); px(ctx, "#a33", x + 6, y + 22, 8, 3);
  } else if (ch === "S") { // quest board
    px(ctx, "#5a3a1a", x + 4, y + 4, 24, 20); px(ctx, "#c9a46a", x + 7, y + 7, 8, 8); px(ctx, "#e8d8a8", x + 17, y + 9, 8, 8); px(ctx, "#5a3a1a", x + 14, y + 24, 4, 6);
  } else if (ch === "G") { // zone gate: glowing portal
    px(ctx, "#2a6a6a", x + 4, y + 2, 24, 28); px(ctx, "#4ae0d0", x + 8, y + 6, 16, 20); px(ctx, "#bffff6", x + 13, y + 11, 6, 10);
  } else if (ch === "H") { // hiring board
    px(ctx, "#5a3a1a", x + 4, y + 4, 24, 22); px(ctx, "#d8d058", x + 8, y + 8, 7, 6); px(ctx, "#fff", x + 17, y + 8, 7, 6); px(ctx, "#d8d058", x + 8, y + 17, 16, 5);
  } else if (ch === "M") { // sealed door of the master
    px(ctx, "#3a3f4b", x, y, T, T);
    if (sealedOpen) { px(ctx, "#5a2a8a", x + 4, y + 2, 24, 28); px(ctx, "#b06ae0", x + 8, y + 6, 16, 20); px(ctx, "#f0d8ff", x + 13, y + 11, 6, 10); }
  }
}

export function drawPlayer(ctx: Ctx, x: number, y: number, fx: number, fy: number) {
  px(ctx, "rgba(0,0,0,0.3)", x - 8, y + 8, 16, 4); // shadow
  px(ctx, "#2a6a8a", x - 6, y - 2, 12, 11); // body
  px(ctx, "#f0c8a0", x - 5, y - 10, 10, 9); // head
  px(ctx, "#5a3a1a", x - 5, y - 11, 10, 4); // hair
  px(ctx, "#222", x - 3 + fx * 2, y - 6 + fy * 2, 2, 2); px(ctx, "#222", x + 1 + fx * 2, y - 6 + fy * 2, 2, 2); // eyes lean toward facing
  px(ctx, "#333", x - 5, y + 9, 4, 3); px(ctx, "#333", x + 1, y + 9, 4, 3); // boots
}

// Slice 14 DRAFT monster looks. Only the slime existed before.
export function drawMonster(ctx: Ctx, x: number, y: number, kind: string, t: number, species?: string) {
  if (species?.startsWith("boss-")) { drawBoss(ctx, x, y, species, t, kind === "boss" ? 2 : 1); return; }
  if (kind === "normal" && species && species !== "slime") { drawCritter(ctx, x, y, species, t); return; }
  const base = kind === "special" ? "#e8a020" : kind === "exam" ? "#a04ee0" : "#6ac84a";
  const dark = kind === "special" ? "#a06a10" : kind === "exam" ? "#6a2a9a" : "#3a8a2a";
  const bob = Math.round(Math.sin(t * 6 + x) * 1.5), big = kind === "normal" ? 0 : 3;
  px(ctx, "rgba(0,0,0,0.3)", x - 11 - big, y + 8, 22 + big * 2, 4);
  px(ctx, base, x - 10 - big, y - 6 + bob - big, 20 + big * 2, 14 + big); // slime body
  px(ctx, base, x - 7 - big, y - 10 + bob - big, 14 + big * 2, 5);
  px(ctx, dark, x - 10 - big, y + 4 + bob, 20 + big * 2, 4);
  px(ctx, "#fff", x - 6, y - 4 + bob, 4, 4); px(ctx, "#fff", x + 2, y - 4 + bob, 4, 4);
  px(ctx, "#111", x - 5, y - 3 + bob, 2, 2); px(ctx, "#111", x + 3, y - 3 + bob, 2, 2);
  if (kind !== "normal") { px(ctx, "#ffe14a", x - 6, y - 15 + bob - big, 12, 3); px(ctx, "#ffe14a", x - 6, y - 18 + bob - big, 3, 3); px(ctx, "#ffe14a", x + 3, y - 18 + bob - big, 3, 3); } // little crown
}

function drawCritter(ctx: Ctx, x: number, y: number, species: string, t: number) {
  const bob = Math.round(Math.sin(t * 6 + x) * 1.5);
  px(ctx, "rgba(0,0,0,0.3)", x - 10, y + 8, 20, 4);
  if (species === "cave-bat") {
    const flap = Math.sin(t * 18 + x) > 0 ? -4 : 2;
    px(ctx, "#4a3a5a", x - 16, y - 8 + flap + bob, 10, 5); px(ctx, "#4a3a5a", x + 6, y - 8 + flap + bob, 10, 5); // wings
    px(ctx, "#5e4a70", x - 6, y - 10 + bob, 12, 12); // body
    px(ctx, "#5e4a70", x - 6, y - 14 + bob, 3, 4); px(ctx, "#5e4a70", x + 3, y - 14 + bob, 3, 4); // ears
    px(ctx, "#ffe14a", x - 4, y - 7 + bob, 2, 2); px(ctx, "#ffe14a", x + 2, y - 7 + bob, 2, 2);
  } else if (species === "mushroom") {
    px(ctx, "#e8dcc0", x - 5, y - 2, 10, 10); // stem
    px(ctx, "#c8423a", x - 12, y - 12 + bob, 24, 10); px(ctx, "#c8423a", x - 8, y - 15 + bob, 16, 3); // cap
    px(ctx, "#fff", x - 8, y - 11 + bob, 3, 3); px(ctx, "#fff", x + 4, y - 13 + bob, 3, 3);
    px(ctx, "#111", x - 3, y + 1, 2, 2); px(ctx, "#111", x + 2, y + 1, 2, 2); px(ctx, "#111", x - 3, y - 1, 7, 1); // angry brow
  } else {
    px(ctx, "#a82a2a", x - 10, y - 8 + bob, 20, 16); px(ctx, "#a82a2a", x - 7, y - 11 + bob, 14, 3); // apple
    px(ctx, "#6a4a2a", x - 1, y - 15 + bob, 2, 4); px(ctx, "#4a8a3a", x + 1, y - 15 + bob, 5, 2); // stalk and leaf
    px(ctx, "#9aa0aa", x - 10, y - 6 + bob, 20, 4); // little helmet visor
    px(ctx, "#111", x - 5, y - 5 + bob, 3, 2); px(ctx, "#111", x + 2, y - 5 + bob, 3, 2);
  }
}

// ---- side-scrolling field art (placeholder pixel look) ----
const SKY: [string, string][] = [["#6ab8e8", "#cfeeff"], ["#2a2448", "#5a4a7a"], ["#1a1a30", "#3a2a4a"]];
export function drawFieldBackdrop(ctx: Ctx, zone: number, camX: number, w: number, h: number) {
  const [top, bot] = SKY[zone] ?? SKY[0];
  const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, top); g.addColorStop(1, bot);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  // far hills scroll slower than the camera (parallax)
  const hill = zone === 0 ? "#7ac27a" : zone === 1 ? "#3a3a68" : "#2a2a48";
  ctx.fillStyle = hill;
  for (let i = -1; i < 8; i++) {
    const bx = i * 130 - ((camX * 0.3) % 130);
    ctx.fillRect(bx, h - 190 - ((i * 37) % 3) * 22, 130, 190);
    ctx.fillRect(bx + 20, h - 205 - ((i * 37) % 3) * 22, 90, 16);
  }
  const hill2 = zone === 0 ? "#5aa85a" : zone === 1 ? "#2a2a52" : "#1e1e3a";
  ctx.fillStyle = hill2;
  for (let i = -1; i < 6; i++) {
    const bx = i * 170 - ((camX * 0.55) % 170);
    ctx.fillRect(bx, h - 140 - ((i * 53) % 2) * 20, 170, 140);
    ctx.fillRect(bx + 30, h - 154 - ((i * 53) % 2) * 20, 110, 14);
  }
}

export function drawFieldTile(ctx: Ctx, ch: string, x: number, y: number, T: number, c: number, r: number, above: string, zone: number) {
  const h = hash(c, r);
  if (ch === "#") {
    const dirt = zone === 0 ? "#7a5a3a" : zone === 1 ? "#4a4a5e" : "#3a3048";
    const grass = zone === 0 ? "#3a9a45" : zone === 1 ? "#5a7a8a" : "#6a3a7a";
    px(ctx, dirt, x, y, T, T);
    px(ctx, "rgba(0,0,0,0.18)", x + (h % 20), y + ((h >> 5) % 22) + 6, 5, 4);
    px(ctx, "rgba(255,255,255,0.08)", x + ((h >> 9) % 22), y + ((h >> 3) % 20) + 8, 4, 3);
    if (above !== "#") { px(ctx, grass, x, y, T, 8); px(ctx, "rgba(255,255,255,0.18)", x, y, T, 2); px(ctx, grass, x + (h % 24), y + 8, 4, 5); }
  } else if (ch === "-") {
    px(ctx, "#8a5a2a", x, y, T, 10);
    px(ctx, "#b07a3a", x, y, T, 3);
    px(ctx, "#5a3a1a", x + 4, y + 10, 3, 6); px(ctx, "#5a3a1a", x + T - 7, y + 10, 3, 6);
    px(ctx, "#6a4420", x + 15, y + 3, 2, 7);
  }
}

// Door back to the guild at the left edge of every field.
export function drawGuildDoor(ctx: Ctx, groundTop: number) {
  px(ctx, "#3a3f4b", 0, groundTop - 72, 22, 72);
  px(ctx, "#6a4420", 4, groundTop - 64, 14, 64); px(ctx, "#8a5a2a", 6, groundTop - 60, 10, 58); px(ctx, "#ffd84a", 13, groundTop - 32, 2, 3);
}

// Slice 24 bosses: the field's own monster drawn big, with a gold crown and a boss-only detail.
const BOSS_LOOK: Record<string, string> = { "boss-coo": "slime", "boss-gloom": "cave-bat", "boss-monarch": "apple" };
export function drawBoss(ctx: Ctx, x: number, y: number, species: string, t: number, scale: number) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  const look = BOSS_LOOK[species] ?? "slime";
  if (look === "slime") {
    drawMonster(ctx, 0, 0, "normal", t, "slime");
    px(ctx, "#cfd6e0", -10, -2, 4, 3); px(ctx, "#cfd6e0", 6, -2, 4, 3); // pigeon wings
    px(ctx, "#f0a020", -2, 0, 4, 2); // beak
  } else if (look === "cave-bat") {
    drawMonster(ctx, 0, 0, "normal", t, "cave-bat");
    px(ctx, "#e0303a", -4, -7, 2, 2); px(ctx, "#e0303a", 2, -7, 2, 2); // red eyes
  } else {
    drawMonster(ctx, 0, 0, "normal", t, "apple");
    px(ctx, "#5a1a6a", -12, 0, 3, 8); px(ctx, "#5a1a6a", 9, 0, 3, 8); // royal cape
  }
  const bob = Math.round(Math.sin(t * 6) * 1.5);
  px(ctx, "#ffd23a", -7, -20 + bob, 14, 3); px(ctx, "#ffd23a", -7, -23 + bob, 3, 3); px(ctx, "#ffd23a", -2, -24 + bob, 4, 4); px(ctx, "#ffd23a", 4, -23 + bob, 3, 3);
  px(ctx, "#e0303a", -1, -22 + bob, 2, 2); // crown jewel
  ctx.restore();
}
