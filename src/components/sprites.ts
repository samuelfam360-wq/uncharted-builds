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

export function drawMonster(ctx: Ctx, x: number, y: number, kind: string, t: number) {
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
