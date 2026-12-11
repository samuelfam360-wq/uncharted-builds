// Look B (Samuel's pick, 11 Dec 2026): pixel art made from his Canva designs, two art pixels per game pixel.
// The canvas is drawn at 2x and every call here takes game-pixel coordinates.
// Images come from public/art/pixel (built by tools/build_pixel_art.py). Until they load, Game.tsx falls back to sprites.ts.
import { MASTERIES, MONSTER, SKILL_COOLDOWN, ZONES, RANKS, SPECIES, type MasteryId } from "@/game/content";
import { equippedWeapons, skillBar, expNeeded, type GameState, type Monster } from "@/game/engine";
import { FIELDS, FTILE, GROUND_TOP, MH, PH } from "@/game/field";
import { drawText, textWidth } from "./pixelFont";

type Ctx = CanvasRenderingContext2D;
export const ART_SCALE = 2;
const S = ART_SCALE;

const HERO_CLASSES = ["free", "swordsman", "mage", "assassin", "ranger", "saint", "monk", "tanker", "blacksmith", "gunslinger", "tamer"];
const NAMES = [
  ...HERO_CLASSES.flatMap((c) => ["idle", "walk", "attack"].map((p) => `hero-${c}-${p}`)),
  "slime", "slime-special", "slime-exam", "bat", "shroom", "apple", "villager-a", "villager-b",
  "sky-meadow", "sky-cave", "sky-orchard", "ground-meadow", "ground-cave", "ground-orchard", "ledge-meadow", "ledge-cave", "ledge-orchard",
];
const imgs: Record<string, HTMLImageElement> = {};
let anchors: Record<string, number> = {};
let ready = false;
let loading: Promise<void> | null = null;

export function loadArt(): Promise<void> {
  if (loading) return loading;
  const one = (n: string) => new Promise<void>((res) => {
    const i = new Image();
    i.onload = () => { imgs[n] = i; res(); };
    i.onerror = () => res();
    i.src = `/art/pixel/${n}.png`;
  });
  loading = Promise.all([
    ...NAMES.map(one),
    fetch("/art/pixel/anchors.json").then((r) => r.json()).then((a) => { anchors = a; }).catch(() => undefined),
  ]).then(() => { ready = NAMES.every((n) => imgs[n]); });
  return loading;
}
export const artReady = () => ready;

const CLASS_BY_MASTERY: Record<MasteryId, string> = {
  sword: "swordsman", staff: "mage", dagger: "assassin", arrow: "ranger", holy: "saint",
  strength: "monk", shield: "tanker", hammer: "blacksmith", gun: "gunslinger", tamer: "tamer",
};
export function heroClass(s: GameState): string {
  const w = equippedWeapons(s)[0]?.weapon;
  return w ? CLASS_BY_MASTERY[w.mastery] : "free";
}

// ---------- small helpers ----------
const snap = (v: number) => Math.round(v * S) / S;
const px = (ctx: Ctx, c: string, x: number, y: number, w: number, h: number) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
function glow(ctx: Ctx, x: number, y: number, r: number, rgb: string, a: number) {
  if (a <= 0 || r <= 0) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

// Draws an image so that its anchor (body centre) sits on x and its feet on bottom. k shrinks it (pets).
function sprite(ctx: Ctx, name: string, x: number, bottom: number, flip = false, k = 1) {
  const img = imgs[name]; if (!img) return { top: bottom, w: 0 };
  const w = (img.width / S) * k, h = (img.height / S) * k, a = anchors[name] ?? 0.5;
  const left = snap(x - (flip ? 1 - a : a) * w), top = snap(bottom - h);
  if (!flip) ctx.drawImage(img, left, top, w, h);
  else { ctx.save(); ctx.translate(left + w, top); ctx.scale(-1, 1); ctx.drawImage(img, 0, 0, w, h); ctx.restore(); }
  return { top, w };
}

// ---------- floating numbers and puffs ----------
type Floater = { x: number; y: number; text: string; color: string; born: number; big: boolean };
type Puff = { x: number; y: number; born: number };
const floaters: Floater[] = [];
const puffs: Puff[] = [];
const seenHp = new WeakMap<Monster, number>();
let lastMonsters: Monster[] = [];
let lastKey = "";
let lastPlayerHp = -1;

function trackHits(s: GameState, now: number) {
  const key = `${s.mode}-${s.zone}`;
  for (const m of s.monsters) {
    const prev = seenHp.get(m);
    if (prev !== undefined && m.hp < prev) floaters.push({ x: m.x, y: m.y - MH - 18, text: String(Math.round((prev - m.hp) * 10) / 10), color: "#ffb84a", born: now, big: true });
    seenHp.set(m, m.hp);
  }
  if (key === lastKey) for (const m of lastMonsters) if (!s.monsters.includes(m)) puffs.push({ x: m.x, y: m.y, born: now });
  const p = s.player;
  if (lastPlayerHp >= 0 && key === lastKey && p.hp < lastPlayerHp) floaters.push({ x: p.x, y: p.y - PH - 30, text: `-${lastPlayerHp - p.hp}`, color: "#ff5a6e", born: now, big: false });
  lastPlayerHp = p.hp; lastMonsters = [...s.monsters]; lastKey = key;
}

function drawFloaters(ctx: Ctx, now: number) {
  for (let i = floaters.length - 1; i >= 0; i--) {
    const f = floaters[i], age = now - f.born;
    if (age > 0.9) { floaters.splice(i, 1); continue; }
    const size = f.big ? 3 : 2;
    ctx.globalAlpha = age > 0.6 ? 1 - (age - 0.6) / 0.3 : 1;
    drawText(ctx, f.text, f.x - textWidth(f.text, size) / 2, f.y - age * 26, f.color, size, "#2a0c10");
    ctx.globalAlpha = 1;
  }
  for (let i = puffs.length - 1; i >= 0; i--) {
    const p = puffs[i], age = now - p.born;
    if (age > 0.45) { puffs.splice(i, 1); continue; }
    const r = 4 + age * 40;
    ctx.globalAlpha = 1 - age / 0.45;
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      px(ctx, k % 2 ? "#fff6c8" : "#ffd0f0", snap(p.x + Math.cos(a) * r - 1), snap(p.y + Math.sin(a) * r - 1), 2, 2);
    }
    ctx.globalAlpha = 1;
  }
}

// ---------- hero ----------
const hero = { x: 0, y: 0, face: 1, walk: 0 };
export function drawHero(ctx: Ctx, s: GameState, bottom: number, now: number, k = 1) {
  const p = s.player;
  const moved = Math.hypot(p.x - hero.x, p.y - hero.y);
  hero.walk = moved > 0.05 ? 0.15 : Math.max(0, hero.walk - 1 / 60);
  hero.x = p.x; hero.y = p.y;
  if (p.facing.x > 0) hero.face = 1; else if (p.facing.x < 0) hero.face = -1;
  const cls = heroClass(s);
  const pose = p.atkFlash > 0 ? "attack" : hero.walk > 0 && Math.floor(now * 8) % 2 ? "walk" : "idle";
  const bob = pose === "idle" && hero.walk <= 0 ? (Math.floor(now * 2) % 2 ? 0.5 : 0) : 0;
  px(ctx, "rgba(20,10,40,0.35)", snap(p.x - 11), snap(bottom - 1), 22, 3);
  glow(ctx, p.x, bottom - 20, 28, "90,230,255", 0.13);
  ctx.globalAlpha = p.invuln > 0 && Math.floor(p.invuln * 20) % 2 ? 0.4 : 1;
  sprite(ctx, `hero-${cls}-${pose}`, p.x, bottom + 1 + bob, hero.face < 0, k);
  ctx.globalAlpha = 1;
}

// ---------- monsters ----------
function monsterArt(m: Pick<Monster, "kind" | "species">): string {
  if (m.kind === "special") return "slime-special";
  if (m.kind === "exam") return "slime-exam";
  if (m.species === "cave-bat") return "bat";
  if (m.species === "mushroom") return "shroom";
  if (m.species === "apple") return "apple";
  return "slime";
}
export function monsterName(m: Pick<Monster, "kind" | "species">): string {
  if (m.kind === "special") return "Golden Slime";
  if (m.kind === "exam") return "Exam Slime";
  return SPECIES.find((x) => x.id === (m.species ?? "slime"))?.name ?? MONSTER.name;
}

// Draws a monster standing with its feet on bottom. k < 1 for pets.
export function drawMonsterArt(ctx: Ctx, m: Pick<Monster, "kind" | "species" | "dir" | "x">, x: number, bottom: number, t: number, k = 1, label = true, hpFrac?: number) {
  const name = monsterArt(m);
  const phase = t * 6 + m.x * 0.05;
  let lift = 0;
  if (name.startsWith("slime")) lift = Math.round(Math.max(0, Math.sin(phase)) * 3 * k * 2) / 2;
  else if (name === "bat") lift = 6 * k + Math.sin(phase) * 2.5;
  else lift = Math.floor(phase) % 2 ? 0.5 : 0;
  px(ctx, "rgba(20,10,40,0.35)", snap(x - 10 * k), snap(bottom - 1), Math.round(20 * k), 3);
  if (m.kind === "special") glow(ctx, x, bottom - 14, 30, "255,200,80", 0.25);
  if (m.kind === "exam") glow(ctx, x, bottom - 14, 30, "180,110,255", 0.3);
  const flip = name !== "shroom" && name !== "bat" ? (m.dir ?? -1) < 0 : false;
  const { top } = sprite(ctx, name, x, bottom - lift, flip, k);
  if (m.kind && m.kind !== "normal") { // little crown
    const cy = snap(top - 6);
    px(ctx, "#3a2006", x - 7, cy - 1, 14, 6); px(ctx, "#ffd84a", x - 6, cy, 12, 4);
    px(ctx, "#ffd84a", x - 6, cy - 3, 2, 3); px(ctx, "#ffd84a", x - 1, cy - 4, 2, 4); px(ctx, "#ffd84a", x + 4, cy - 3, 2, 3);
    px(ctx, "#ff5a8a", x - 1, cy + 1, 2, 2);
  }
  if (hpFrac !== undefined) {
    const by = snap(top - (m.kind && m.kind !== "normal" ? 14 : 6));
    px(ctx, "#140c22", x - 13, by, 26, 4); px(ctx, "#5a1a2a", x - 12, by + 1, 24, 2);
    px(ctx, "#ff4f6a", x - 12, by + 1, Math.round(24 * Math.max(0, Math.min(1, hpFrac))), 2);
  }
  if (label) nameTag(ctx, monsterName(m), x, bottom + 3, m.kind === "special" ? "#ffd84a" : m.kind === "exam" ? "#d8b8ff" : "#ffffff");
}

function nameTag(ctx: Ctx, name: string, cx: number, y: number, color: string) {
  const w = textWidth(name) + 6, left = Math.round(cx - w / 2);
  px(ctx, "rgba(16,10,32,0.75)", left, y, w, 9);
  drawText(ctx, name, left + 3, y + 2, color);
}

export function drawPetArt(ctx: Ctx, s: GameState, t: number) {
  const pet = s.pets.find((p) => p.active);
  if (!pet || !s.petPos) return;
  const { x } = s.petPos, bottom = s.mode === "field" ? s.petPos.y + MH : s.petPos.y;
  const face = s.player.x >= x ? 1 : -1;
  const parts = pet.species.split("+");
  drawMonsterArt(ctx, { species: parts[0], kind: "normal", dir: face, x: 0 }, x, bottom, t, 0.7, false);
  if (parts[1]) drawMonsterArt(ctx, { species: parts[1], kind: "normal", dir: face, x: 5 }, x - face * 9, bottom - 2, t, 0.4, false);
  const hy = snap(bottom - 30);
  px(ctx, "#ff6b8a", x - 3, hy, 2, 2); px(ctx, "#ff6b8a", x + 1, hy, 2, 2); px(ctx, "#ff6b8a", x - 3, hy + 2, 6, 2); px(ctx, "#ff6b8a", x - 1, hy + 4, 2, 2);
}

// ---------- shots and swings ----------
export function drawShotsArt(ctx: Ctx, s: GameState, t: number) {
  for (const sh of s.shots) {
    const ux = Math.sign(sh.vx) || 1;
    if (sh.pierce) {
      glow(ctx, sh.x, sh.y, 14, "190,130,255", 0.6);
      px(ctx, "#f4e8ff", snap(sh.x - 2), snap(sh.y - 2), 4, 4);
      for (let i = 1; i < 4; i++) px(ctx, "#c9a0ff", snap(sh.x - ux * i * 4 - 1), snap(sh.y - 1 + Math.sin(t * 30 + i) * 1.5), 2, 2);
    } else if (sh.mastery === "gun") {
      glow(ctx, sh.x, sh.y, 8, "255,220,90", 0.6);
      px(ctx, "#fff6c0", snap(sh.x - 2), snap(sh.y - 1), 4, 2);
      px(ctx, "rgba(255,210,80,0.5)", snap(ux > 0 ? sh.x - 12 : sh.x + 2), snap(sh.y - 0.5), 10, 1);
    } else {
      ctx.save(); ctx.translate(snap(sh.x), snap(sh.y)); if (ux < 0) ctx.scale(-1, 1);
      px(ctx, "#6a4420", -12, -0.5, 10, 1); px(ctx, "#d8dde8", -3, -1, 4, 2); px(ctx, "#ffffff", 0, -0.5, 1.5, 1);
      px(ctx, "#ff7ab8", -13, -1.5, 2, 1); px(ctx, "#ff7ab8", -13, 0.5, 2, 1);
      ctx.restore();
    }
  }
}

// A short glowing arc in front of the hero while a melee hit lands.
export function drawSwing(ctx: Ctx, s: GameState, sideways: boolean) {
  const p = s.player;
  if (p.atkFlash <= 0 || p.flashRange <= 0) return;
  const fx = sideways ? (hero.face < 0 ? -1 : 1) : p.facing.x, fy = sideways ? 0 : p.facing.y;
  const cx = p.x + fx * (8 + p.flashRange / 2), cy = (sideways ? p.y - 4 : p.y) + fy * (8 + p.flashRange / 2);
  const ang = Math.atan2(fy, fx), r = Math.max(10, p.flashRange / 2 + 4);
  ctx.save();
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(120,240,255,0.35)"; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(p.x, sideways ? p.y - 4 : p.y, r + 8, ang - 0.7, ang + 0.7); ctx.stroke();
  ctx.strokeStyle = "rgba(230,255,255,0.95)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(p.x, sideways ? p.y - 4 : p.y, r + 8, ang - 0.6, ang + 0.6); ctx.stroke();
  ctx.restore();
  glow(ctx, cx, cy, 18, "120,240,255", 0.25);
}

// ---------- side-scrolling fields ----------
const ZONE_LOOK = [
  { sky: "sky-meadow", ground: "ground-meadow", ledge: "ledge-meadow", hill: "#2c2a55", tree: "#211f44", bits: ["255,226,140", "255,150,220"], mush: true },
  { sky: "sky-cave", ground: "ground-cave", ledge: "ledge-cave", hill: "#251d48", tree: "#1a1438", bits: ["140,240,255", "200,160,255"], mush: false },
  { sky: "sky-orchard", ground: "ground-orchard", ledge: "ledge-orchard", hill: "#2a1230", tree: "#1c0a22", bits: ["255,120,80", "255,190,120"], mush: false },
];

export function drawFieldArt(ctx: Ctx, s: GameState, camX: number, W: number, H: number, t: number) {
  const look = ZONE_LOOK[s.zone] ?? ZONE_LOOK[0];
  const grid = FIELDS[s.zone] ?? FIELDS[0];
  trackHits(s, t);

  // far backdrop
  px(ctx, "#1c1636", 0, 0, W, H);
  const sky = imgs[look.sky];
  ctx.drawImage(sky, snap(-camX * 0.2), 0, sky.width / S, sky.height / S);
  // middle layer
  if (s.zone === 1) drawStalactites(ctx, camX * 0.45, W);
  else drawRidge(ctx, camX * 0.45, look.hill, look.tree, s.zone === 2, H);
  // drifting lights
  for (let i = 0; i < 24; i++) {
    const fx = ((i * 97 + 40 - camX * 0.7) % (W + 40) + W + 40) % (W + 40) - 20;
    const fy = 110 + ((i * 53) % 270) + Math.sin(t * 1.3 + i) * 6 - (s.zone === 2 ? (t * 12 + i * 30) % 60 : 0);
    const a = 0.5 + 0.5 * Math.sin(t * 3 + i * 1.7);
    const rgb = look.bits[i % 3 ? 0 : 1];
    glow(ctx, fx, fy, 6, rgb, 0.35 * a);
    px(ctx, `rgb(${rgb})`, snap(fx), snap(fy), 1, 1);
  }

  ctx.save(); ctx.translate(-snap(camX), 0);
  // ground
  const g = imgs[look.ground], gw = g.width / S, gh = g.height / S;
  for (let x = Math.floor(camX / gw) * gw; x < camX + W; x += gw) ctx.drawImage(g, x, GROUND_TOP, gw, gh);
  for (let c = Math.floor(camX / FTILE) - 1; c < (camX + W) / FTILE + 1; c++) {
    const h = (c * 2654435761) >>> 0;
    if (h % 5 !== 0 || c < 2) continue;
    const x = c * FTILE + ((h >> 8) % 20), k = 0.8 + ((h >> 4) % 3) * 0.25;
    if (look.mush) mushroom(ctx, x, GROUND_TOP + 4, k, t + c);
    else if (s.zone === 1) crystal(ctx, x, GROUND_TOP + 4, k, t + c);
    else deadSprout(ctx, x, GROUND_TOP + 4, k);
  }
  // one-way ledges
  for (let r = 0; r < grid.length - 2; r++) {
    let c = 0;
    while (c < grid[r].length) {
      if (grid[r][c] !== "-") { c++; continue; }
      let e = c; while (e + 1 < grid[r].length && grid[r][e + 1] === "-") e++;
      ledge(ctx, imgs[look.ledge], c * FTILE, r * FTILE, (e - c + 1) * FTILE, s.zone);
      c = e + 1;
    }
  }
  guildDoor(ctx, t);
  // monsters
  for (const m of s.monsters) drawMonsterArt(ctx, m, m.x, m.y + MH, t, 1, true, m.hp / (m.maxHp ?? MONSTER.hp));
  drawPetArt(ctx, s, t);
  drawHero(ctx, s, s.player.y + PH, t);
  drawShotsArt(ctx, s, t);
  drawSwing(ctx, s, true);
  drawFloaters(ctx, t);
  ctx.restore();
  drawHud(ctx, s, W, H, ZONES[s.zone]?.name ?? "Field");
}

function drawRidge(ctx: Ctx, off: number, hill: string, tree: string, dead: boolean, H: number) {
  const base = 392;
  for (let k = -1; k < 4; k++) {
    const x0 = Math.round(k * 320 - (off % 320));
    ctx.fillStyle = hill;
    for (let x = 0; x < 320; x += 2) {
      const y = base - 18 - Math.round(Math.sin((x / 320) * Math.PI * 2) * 10 + Math.sin((x / 320) * Math.PI * 6) * 4);
      ctx.fillRect(x0 + x, y, 2, H - y);
    }
    for (const [tx, th] of [[30, 46], [58, 34], [140, 52], [176, 38], [250, 44], [290, 30]]) {
      if (dead) deadTree(ctx, x0 + tx, base - 14, th, tree); else pine(ctx, x0 + tx, base - 14, th, tree);
    }
  }
}

function pine(ctx: Ctx, x: number, bottom: number, h: number, color: string) {
  ctx.fillStyle = color;
  const tiers = 3, th = h / tiers;
  for (let t = 0; t < tiers; t++) {
    const top = bottom - h + t * th * 0.8;
    for (let i = 0; i < th + 4; i += 1) {
      const w = Math.round((4 + t * 4 + i * 0.9) / 2) * 2;
      ctx.fillRect(x - w / 2, Math.round(top + i), w, 1);
    }
  }
  ctx.fillRect(x - 1, bottom - 2, 3, 6);
}

function deadTree(ctx: Ctx, x: number, bottom: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 2, bottom - h, 4, h + 4);
  for (let i = 0; i < 4; i++) {
    const y = bottom - h + 6 + i * (h / 5), d = i % 2 ? 1 : -1, len = 10 - i * 2;
    for (let j = 0; j < len; j++) ctx.fillRect(x + d * (2 + j), y - Math.floor(j / 2), 2, 2);
  }
}

function drawStalactites(ctx: Ctx, off: number, W: number) {
  for (let k = -1; k < 4; k++) {
    const x0 = Math.round(k * 300 - (off % 300));
    for (const [sx, sh] of [[20, 50], [70, 30], [120, 64], [190, 40], [240, 56], [280, 26]]) {
      for (let i = 0; i < sh; i++) {
        const w = Math.max(1, Math.round((sh - i) / 5));
        px(ctx, "rgba(46,34,96,0.8)", x0 + sx - w, i, w * 2, 1);
      }
      if (x0 + sx > -20 && x0 + sx < W + 20) glow(ctx, x0 + sx, sh, 8, "140,240,255", 0.25);
    }
  }
}

function mushroom(ctx: Ctx, x: number, y: number, k: number, t: number) {
  x = Math.round(x);
  glow(ctx, x, y - 6 * k, 16 * k, "255,140,210", 0.25 + 0.1 * Math.sin(t * 2));
  const w = Math.round((10 * k) / 2) * 2, h = Math.round(6 * k), c = Math.round(5 * k), cy = y - h - c + 1;
  px(ctx, "#f4e6d8", x - 1, y - h, 3, h);
  px(ctx, "#2a1830", x - w / 2 - 1, cy - 1, w + 2, c + 2);
  px(ctx, "#ff8fcf", x - w / 2, cy, w, c);
  px(ctx, "#ffd0ec", x - w / 2 + 1, cy, w - 2, 1);
  px(ctx, "#fff4fb", x - 2, cy + 1, 2, 2);
}

function crystal(ctx: Ctx, x: number, y: number, k: number, t: number) {
  x = Math.round(x);
  glow(ctx, x, y - 8 * k, 16 * k, "140,240,255", 0.3 + 0.1 * Math.sin(t * 2));
  const h = Math.round(12 * k);
  for (let i = 0; i < h; i++) {
    const w = Math.max(1, Math.round(((h - i) / h) * 3 * k));
    px(ctx, i < 2 ? "#e8ffff" : "#7fe0f0", x - w, y - i, w * 2, 1);
    px(ctx, "#4aa8d0", x, y - i, w, 1);
  }
}

function deadSprout(ctx: Ctx, x: number, y: number, k: number) {
  x = Math.round(x);
  const h = Math.round(9 * k);
  px(ctx, "#2a1424", x, y - h, 2, h);
  px(ctx, "#2a1424", x - 3, y - h + 2, 3, 1); px(ctx, "#2a1424", x + 2, y - h + 4, 3, 1);
  px(ctx, "#c83a4a", x - 4, y - h + 1, 2, 2);
}

function ledge(ctx: Ctx, img: HTMLImageElement, x: number, y: number, w: number, zone: number) {
  const ih = img.height / S;
  const under = zone === 1 ? ["#1a1238", "#3e3270", "#2c2258"] : zone === 2 ? ["#1a0c1c", "#4a2236", "#341828"] : ["#1c1230", "#6b3d46", "#4e2a3a"];
  px(ctx, under[0], x - 1, y + 1, w + 2, ih + 9);
  px(ctx, under[1], x, y + ih - 2, w, 8);
  px(ctx, under[2], x, y + ih + 4, w, 2);
  for (let i = 6; i < w - 4; i += 11) px(ctx, zone === 1 ? "#7fe0f0" : zone === 2 ? "#8a3a4a" : "#3b6a4a", x + i, y + ih + 6, 1, 3 + (i % 4));
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, ih); ctx.clip();
  for (let i = 0; i < w; i += img.width / S) ctx.drawImage(img, x + i, y, img.width / S, ih);
  ctx.restore();
  px(ctx, "rgba(255,255,255,0.22)", x, y, w, 1);
}

// The way back to the guild, at the left edge of every field.
function guildDoor(ctx: Ctx, t: number) {
  const b = GROUND_TOP;
  px(ctx, "#1a1230", 0, b - 78, 30, 78);
  px(ctx, "#5a5478", 0, b - 76, 28, 76); px(ctx, "#77719a", 0, b - 76, 28, 2);
  for (let y = b - 70; y < b; y += 8) px(ctx, "#48426a", 0, y, 28, 1);
  px(ctx, "#2a1a10", 5, b - 62, 18, 62);
  px(ctx, "#7a4a24", 6, b - 60, 16, 60); px(ctx, "#9a6030", 6, b - 60, 16, 2);
  px(ctx, "#5a341a", 13, b - 60, 1, 60);
  px(ctx, "#ffd84a", 18, b - 32, 2, 3);
  glow(ctx, 32, b - 58, 16, "255,200,110", 0.45 + 0.08 * Math.sin(t * 7));
  px(ctx, "#2a1a10", 30, b - 64, 6, 10); px(ctx, "#ffcc66", 31, b - 62, 4, 6);
  px(ctx, "rgba(16,10,32,0.8)", 1, b - 90, 34, 10);
  drawText(ctx, "GUILD", 4, b - 88, "#ffe7a8");
}

// ---------- guild hall (top-down) ----------
let hallCache: { canvas: HTMLCanvasElement; key: string } | null = null;

export function drawHallArt(ctx: Ctx, s: GameState, grid: string[], T: number, W: number, H: number, t: number, sealedTint: number) {
  trackHits(s, t);
  const key = `${s.zone}-${s.sealed}-${s.won}`;
  if (!hallCache || hallCache.key !== key) {
    const c = document.createElement("canvas"); c.width = W * S; c.height = H * S;
    const cx = c.getContext("2d")!; cx.setTransform(S, 0, 0, S, 0, 0); cx.imageSmoothingEnabled = false;
    paintHall(cx, grid, T, s.sealed);
    hallCache = { canvas: c, key };
  }
  ctx.drawImage(hallCache.canvas, 0, 0, W, H);
  // living bits: torches, crystal ball, portal, sealed door
  for (let r = 0; r < grid.length; r++) for (let c = 0; c < grid[r].length; c++) {
    const ch = grid[r][c], x = c * T, y = r * T;
    if (ch === "T") { glow(ctx, x + 16, y + 12, 22, "120,170,255", 0.35 + 0.1 * Math.sin(t * 3)); px(ctx, "#ffffff", x + 12, y + 8 + Math.round(Math.sin(t * 2)), 2, 2); }
    if (ch === "G") portal(ctx, x, y, t, "74,224,208", "#4ae0d0", "#bffff6");
    if (ch === "E") glow(ctx, x + 16, y + 16, 22, "120,230,120", 0.2 + 0.05 * Math.sin(t * 4));
    if (ch === "M" && s.sealed) portal(ctx, x, y, t, "176,106,224", "#b06ae0", "#f0d8ff");
  }
  for (const [tx, ty] of [[4 * T, 0], [10 * T, 0], [15 * T, 0]]) torch(ctx, tx + 16, ty + 20, t);
  if (sealedTint > 0) { ctx.fillStyle = `rgba(150,30,30,${sealedTint})`; ctx.fillRect(0, 0, W, H); }
  // front desk clerk behind the desk
  for (let r = 0; r < grid.length; r++) { const c = grid[r].indexOf("D"); if (c >= 0) sprite(ctx, "villager-a", c * T + 16, r * T + 10, false, 0.62); }
  for (const m of s.monsters) drawMonsterArt(ctx, m, m.x, m.y + 12, t, 1, true, m.hp / (m.maxHp ?? MONSTER.hp));
  drawPetArt(ctx, s, t);
  drawHero(ctx, s, s.player.y + 14, t, 0.8);
  drawShotsArt(ctx, s, t);
  drawSwing(ctx, s, false);
  drawFloaters(ctx, t);
  drawHud(ctx, s, W, H, "Guild Hall");
}

function torch(ctx: Ctx, x: number, y: number, t: number) {
  const f = Math.sin(t * 9 + x) * 0.5 + Math.sin(t * 13 + x * 2) * 0.5;
  glow(ctx, x, y - 4, 30, "255,170,80", 0.28 + 0.06 * f);
  px(ctx, "#3a2418", x - 2, y - 2, 4, 8); px(ctx, "#5a3a22", x - 3, y - 3, 6, 2);
  px(ctx, "#ff8a2a", x - 2, y - 8 + Math.round(f), 4, 6); px(ctx, "#ffe08a", x - 1, y - 6 + Math.round(f), 2, 3);
}

function portal(ctx: Ctx, x: number, y: number, t: number, rgb: string, mid: string, core: string) {
  glow(ctx, x + 16, y + 16, 26, rgb, 0.35 + 0.08 * Math.sin(t * 2.5));
  ctx.save(); ctx.beginPath(); ctx.ellipse(x + 16, y + 16, 9, 12, 0, 0, Math.PI * 2); ctx.clip();
  px(ctx, mid, x + 6, y + 3, 20, 26);
  for (let i = 0; i < 5; i++) {
    const a = t * 2 + i * 1.3, rr = 3 + i * 2;
    px(ctx, core, snap(x + 16 + Math.cos(a) * rr - 1), snap(y + 16 + Math.sin(a) * rr * 1.3 - 1), 2, 2);
  }
  ctx.restore();
}

// Static hall art, painted once into a cache.
function paintHall(ctx: Ctx, grid: string[], T: number, sealed: boolean) {
  const rows = grid.length, cols = grid[0].length;
  const h = (c: number, r: number) => ((c * 73856093) ^ (r * 19349663)) >>> 0;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const ch = grid[r][c], x = c * T, y = r * T;
    if (ch === "#") { wallTile(ctx, x, y, T, r, c, grid); continue; }
    // warm wooden floor, four planks a tile, staggered joints
    for (let k = 0; k < 4; k++) {
      const py = y + k * 8, shade = (h(c, r * 4 + k) % 3);
      px(ctx, ["#7a5236", "#835a3a", "#71492f"][shade], x, py, T, 8);
      px(ctx, "#94683f", x, py, T, 1);
      px(ctx, "#4e3020", x, py + 7.5, T, 0.5);
      const j = (k + r) % 2 ? 10 : 24;
      px(ctx, "#4e3020", x + j, py, 0.5, 8);
      if (h(c, k) % 4 === 0) px(ctx, "#5e3c26", x + ((h(c, r) >> 3) % 26) + 2, py + 3, 1, 1);
    }
  }
  // rug in the middle of the hall
  const rx = 8 * T + 8, ry = 5 * T + 8, rw = 5 * T - 16, rh = 4 * T - 16;
  px(ctx, "#3a1420", rx - 1, ry - 1, rw + 2, rh + 2);
  px(ctx, "#8a2436", rx, ry, rw, rh);
  px(ctx, "#e2b85c", rx + 4, ry + 4, rw - 8, 1); px(ctx, "#e2b85c", rx + 4, ry + rh - 5, rw - 8, 1);
  px(ctx, "#e2b85c", rx + 4, ry + 4, 1, rh - 8); px(ctx, "#e2b85c", rx + rw - 5, ry + 4, 1, rh - 8);
  for (let i = 0; i < 5; i++) px(ctx, "#b8344a", rx + rw / 2 - 2 - i * 2, ry + rh / 2 - 1 - i * 3 + 6, 4 + i * 4, 2);
  px(ctx, "#e2b85c", rx + rw / 2 - 2, ry + rh / 2 - 2, 4, 4);
  for (let i = 0; i < rw; i += 4) { px(ctx, "#e2b85c", rx + i, ry - 3, 1, 2); px(ctx, "#e2b85c", rx + i, ry + rh + 1, 1, 2); }
  // furniture
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const ch = grid[r][c], x = c * T, y = r * T;
    if (ch === "D") desk(ctx, x, y);
    else if (ch === "T") crystalBall(ctx, x, y);
    else if (ch === "P") junkPile(ctx, x, y);
    else if (ch === "S") board(ctx, x, y, ["#f4e2b0", "#e8d0f0", "#c8e8ff", "#ffe0c0"], "QUESTS");
    else if (ch === "H") board(ctx, x, y, ["#fff2a8", "#ffffff", "#fff2a8"], "HIRING");
    else if (ch === "G") arch(ctx, x, y, "#5a7a8a");
    else if (ch === "M") { arch(ctx, x, y, "#4a3a6a"); if (!sealed) ironDoor(ctx, x, y); }
    else if (ch === "E") fieldDoor(ctx, x, y);
  }
}

function wallTile(ctx: Ctx, x: number, y: number, T: number, r: number, c: number, grid: string[]) {
  const below = grid[r + 1]?.[c];
  const face = below !== undefined && below !== "#"; // the side of the wall we can see
  px(ctx, "#2a2444", x, y, T, T);
  if (face) {
    for (let k = 0; k < 4; k++) {
      const by = y + 8 + k * 6, off = k % 2 ? 0 : 8;
      for (let bx = -off; bx < T; bx += 16) {
        px(ctx, (bx + k + c) % 3 ? "#5a5478" : "#625c82", x + Math.max(0, bx) + 0.5, by + 0.5, Math.min(15, T - Math.max(0, bx)) - 1, 5);
        px(ctx, "#77719a", x + Math.max(0, bx) + 0.5, by + 0.5, Math.min(15, T - Math.max(0, bx)) - 1, 1);
      }
    }
    px(ctx, "#3c3660", x, y, T, 8); px(ctx, "#8c86b0", x, y + 7, T, 1);
    px(ctx, "rgba(10,6,20,0.45)", x, y + T, T, 4); // shadow on the floor
  } else {
    px(ctx, "#3c3660", x, y, T, T);
    px(ctx, "#48426c", x + 2, y + 2, T - 4, T - 4);
    if ((r + c) % 3 === 0) px(ctx, "#34305a", x + 8, y + 10, 6, 4);
  }
  // inner edge highlights toward the floor
  if (grid[r]?.[c + 1] && grid[r][c + 1] !== "#" && !face) px(ctx, "#8c86b0", x + T - 1, y, 1, T);
  if (c > 0 && grid[r][c - 1] !== "#" && !face) px(ctx, "#8c86b0", x, y, 1, T);
  if (r > 0 && grid[r - 1][c] !== "#" && !face) { px(ctx, "#8c86b0", x, y, T, 1); px(ctx, "rgba(10,6,20,0.3)", x, y - 0, T, 0); }
}

function desk(ctx: Ctx, x: number, y: number) {
  px(ctx, "#2a160c", x - 8, y + 9, T2 + 16, 20);
  px(ctx, "#9a6030", x - 7, y + 10, T2 + 14, 7); px(ctx, "#b87a3e", x - 7, y + 10, T2 + 14, 1);
  px(ctx, "#6e4220", x - 7, y + 17, T2 + 14, 11);
  for (let i = 0; i < 4; i++) px(ctx, "#5a341a", x - 4 + i * 11, y + 19, 6, 7);
  px(ctx, "#f8f0dc", x + 2, y + 11, 8, 5); px(ctx, "#c8b898", x + 3, y + 12, 6, 1); px(ctx, "#c8b898", x + 3, y + 14, 5, 0.5);
  px(ctx, "#ffd84a", x + 20, y + 11, 4, 3); px(ctx, "#fff6c0", x + 21, y + 11, 1, 1); // bell
  px(ctx, "#ffffff", x + 13, y + 8, 1, 6); // quill
}
const T2 = 32;

function crystalBall(ctx: Ctx, x: number, y: number) {
  px(ctx, "#1a1230", x + 8, y + 20, 16, 9);
  px(ctx, "#4a3a6a", x + 9, y + 21, 14, 7); px(ctx, "#6a5a8e", x + 9, y + 21, 14, 1);
  px(ctx, "#e2b85c", x + 11, y + 19, 10, 2);
  ctx.fillStyle = "#1a2a5a"; ctx.beginPath(); ctx.arc(x + 16, y + 12, 8.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#5a86e8"; ctx.beginPath(); ctx.arc(x + 16, y + 12, 7.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#9ab8ff"; ctx.beginPath(); ctx.arc(x + 14, y + 10, 4, 0, Math.PI * 2); ctx.fill();
  px(ctx, "#ffffff", x + 11, y + 7, 2, 2);
}

function junkPile(ctx: Ctx, x: number, y: number) {
  px(ctx, "#2a160c", x + 3, y + 15, 26, 15);
  px(ctx, "#8a5a2a", x + 4, y + 16, 24, 13); px(ctx, "#a8743a", x + 4, y + 16, 24, 1);
  px(ctx, "#6a4220", x + 4, y + 21, 24, 1); px(ctx, "#6a4220", x + 15, y + 16, 1, 13);
  // swords and a mace sticking out
  px(ctx, "#1a1230", x + 7, y + 1, 4, 16); px(ctx, "#c8d0dc", x + 8, y + 2, 2, 14); px(ctx, "#ffffff", x + 8, y + 2, 1, 8); px(ctx, "#8a5a2a", x + 6, y + 13, 6, 2);
  px(ctx, "#1a1230", x + 19, y + 4, 4, 13); px(ctx, "#b0b8c8", x + 20, y + 5, 2, 11); px(ctx, "#e2b85c", x + 18, y + 13, 6, 2);
  ctx.fillStyle = "#6a6a7a"; ctx.beginPath(); ctx.arc(x + 25, y + 9, 3.5, 0, Math.PI * 2); ctx.fill();
  px(ctx, "#5a3a20", x + 24.5, y + 12, 1, 5);
  px(ctx, "#a33", x + 9, y + 24, 8, 2);
}

function board(ctx: Ctx, x: number, y: number, notes: string[], word: string) {
  px(ctx, "#2a160c", x + 2, y + 1, 28, 24);
  px(ctx, "#6a4220", x + 3, y + 2, 26, 22); px(ctx, "#8a5a2a", x + 3, y + 2, 26, 1);
  px(ctx, "#b88a5a", x + 5, y + 4, 22, 18);
  notes.forEach((n, i) => {
    const nx = x + 6 + (i % 2) * 10 + (i > 1 ? 1 : 0), ny = y + 5 + Math.floor(i / 2) * 8;
    px(ctx, n, nx, ny, 8, 7); px(ctx, "#c83a4a", nx + 3.5, ny, 1, 1);
    px(ctx, "rgba(60,40,30,0.5)", nx + 1, ny + 3, 6, 0.5); px(ctx, "rgba(60,40,30,0.5)", nx + 1, ny + 5, 4, 0.5);
  });
  px(ctx, "#2a160c", x + 13, y + 25, 6, 6); px(ctx, "#5a3a1a", x + 14, y + 25, 4, 6);
  px(ctx, "rgba(16,10,32,0.85)", x + 16 - textWidth(word) / 2 - 2, y - 8, textWidth(word) + 4, 8);
  drawText(ctx, word, x + 16 - textWidth(word) / 2, y - 6.5, "#ffe7a8");
}

function arch(ctx: Ctx, x: number, y: number, stone: string) {
  px(ctx, "#1a1230", x + 2, y, 28, 32);
  px(ctx, stone, x + 3, y + 1, 26, 31);
  px(ctx, "rgba(255,255,255,0.18)", x + 3, y + 1, 26, 1);
  px(ctx, "#0c0818", x + 7, y + 4, 18, 28);
}

function ironDoor(ctx: Ctx, x: number, y: number) {
  px(ctx, "#3a3650", x + 7, y + 4, 18, 28);
  px(ctx, "#2a2640", x + 15.5, y + 4, 1, 28);
  for (const ry of [8, 16, 24]) px(ctx, "#5a5678", x + 7, y + ry, 18, 1);
  px(ctx, "#b06ae0", x + 12, y + 14, 2, 2); px(ctx, "#b06ae0", x + 18, y + 14, 2, 2);
}

function fieldDoor(ctx: Ctx, x: number, y: number) {
  px(ctx, "#2a2444", x, y, 32, 32);
  px(ctx, "#1a1230", x + 5, y + 1, 22, 31);
  px(ctx, "#7a4a24", x + 6, y + 2, 20, 30); px(ctx, "#9a6030", x + 6, y + 2, 20, 1);
  px(ctx, "#5a341a", x + 15.5, y + 2, 1, 30);
  for (const ry of [8, 22]) px(ctx, "#3a2a2a", x + 6, y + ry, 20, 1.5);
  px(ctx, "#ffd84a", x + 21, y + 17, 2, 2);
  px(ctx, "#6ac84a", x + 10, y + 5, 12, 3); px(ctx, "#bfffa0", x + 11, y + 5.5, 10, 1);
}

// ---------- status bar ----------
function bar(ctx: Ctx, x: number, y: number, w: number, frac: number, fill: string, shine: string, label: string) {
  px(ctx, "#0c0818", x - 1, y - 1, w + 2, 9);
  px(ctx, "#2a2240", x, y, w, 7);
  px(ctx, fill, x, y, Math.round(w * Math.max(0, Math.min(1, frac))), 7);
  px(ctx, shine, x, y, Math.round(w * Math.max(0, Math.min(1, frac))), 2);
  drawText(ctx, label, x + 3, y + 1, "#ffffff", 1, "#0c0818");
}

export function drawHud(ctx: Ctx, s: GameState, W: number, H: number, place: string) {
  const p = s.player;
  const pw = textWidth(place) + 14;
  px(ctx, "rgba(16,10,32,0.72)", 6, 6, pw, 15);
  px(ctx, "#c99a3a", 6, 6, pw, 1);
  drawText(ctx, place, 13, 11, "#ffe7a8");

  const y = H - 30;
  px(ctx, "#0c0818", 0, y - 1, W, 31);
  px(ctx, "#241a3e", 0, y, W, 30);
  px(ctx, "#c99a3a", 0, y + 1, W, 1);
  px(ctx, "#c99a3a", 6, y + 4, 30, 21); px(ctx, "#3a2410", 7, y + 5, 28, 19);
  drawText(ctx, "LV", 11, y + 8, "#ffe7a8"); drawText(ctx, String(p.level), 11, y + 15, "#ffffff");
  const w = equippedWeapons(s)[0]?.weapon;
  drawText(ctx, (s.name || "Adventurer").slice(0, 12), 42, y + 6, "#8ef6ff");
  drawText(ctx, w ? MASTERIES.find((m) => m.id === w.mastery)?.name ?? "" : "No weapon", 42, y + 15, "#b9a8e0");
  bar(ctx, 104, y + 5, 140, p.hp / Math.max(1, p.maxHp), "#e8364f", "#ff8a9a", `HP ${p.hp}/${p.maxHp}`);
  bar(ctx, 104, y + 16, 140, p.exp / expNeeded(p.level), "#e8b83a", "#fff0a0", `EXP ${p.exp}/${expNeeded(p.level)}`);
  const skills = skillBar(s).slice(0, 8);
  const colors = ["#9ef0ff", "#ffcf5a", "#ff7ab8", "#8affb0", "#c9a0ff", "#ffa070", "#7ab8ff", "#f0f0f0"];
  for (let i = 0; i < 8; i++) {
    const sx = 254 + i * 23;
    px(ctx, "#0c0818", sx - 1, y + 4, 21, 22); px(ctx, "#3c2d63", sx, y + 5, 19, 20); px(ctx, "#4c3a7c", sx, y + 5, 19, 1);
    const sk = skills[i];
    if (sk) {
      px(ctx, colors[i], sx + 5, y + 8, 9, 9); px(ctx, "#ffffff", sx + 6, y + 9, 3, 3);
      const cd = s.skillCds[sk.id] ?? 0;
      if (cd > 0) px(ctx, "rgba(10,6,20,0.7)", sx, y + 5, 19, Math.ceil(20 * Math.min(1, cd / SKILL_COOLDOWN)));
    }
    drawText(ctx, String(i + 1), sx + 2, y + 19, sk ? "#ffe7a8" : "#6a5a8e", 1, "#0c0818");
  }
  drawText(ctx, `Coins ${p.coins}`, 444, y + 7, "#ffd84a");
  drawText(ctx, `Rank ${RANKS[s.rank]}`, 444, y + 16, "#b9a8e0");
  const pet = s.pets.find((x) => x.active);
  if (pet) drawText(ctx, `Pet Lv ${pet.level}`, 530, y + 7, "#ffb0d8");
  drawText(ctx, `Funds ${s.guildFunds}`, 530, y + 16, "#9ef0c0");
}

// ---------- slice 30: co-op partners ----------
export type PartnerDraw = { name: string; x: number; y: number; face: number; cls: string; atk: boolean };
/** Partners in the same place, drawn slightly see-through with their name over them. camX is 0 in the hall. */
export function drawPartners(ctx: Ctx, peers: PartnerDraw[], field: boolean, camX: number) {
  if (!peers.length) return;
  ctx.save(); ctx.translate(-snap(camX), 0);
  for (const p of peers) {
    const bottom = field ? p.y + PH : p.y + 14, k = field ? 1 : 0.8;
    const cls = imgs[`hero-${p.cls}-idle`] ? p.cls : "free";
    const pose = p.atk ? "attack" : "idle";
    px(ctx, "rgba(20,10,40,0.35)", snap(p.x - 11), snap(bottom - 1), 22, 3);
    glow(ctx, p.x, bottom - 20, 28, "255,190,90", 0.16);
    ctx.globalAlpha = 0.85;
    const { top } = sprite(ctx, `hero-${cls}-${pose}`, p.x, bottom + 1, p.face < 0, k);
    ctx.globalAlpha = 1;
    const label = p.name.toUpperCase(), w = textWidth(label);
    px(ctx, "rgba(12,8,24,0.75)", snap(p.x - w / 2 - 2), snap(top - 9), w + 4, 8);
    drawText(ctx, label, snap(p.x - w / 2), snap(top - 8), "#ffd27a");
  }
  ctx.restore();
}
