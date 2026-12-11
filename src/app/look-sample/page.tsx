"use client";

// LOOK SAMPLE (not part of the game yet): one side-scrolling field screen in the new pixel look,
// made from Samuel's Canva art. ?look=fine shows the finer version, ?still freezes a frame for screenshots.
import { useEffect, useRef, useState } from "react";
import { FIELDS, FTILE, GROUND_TOP } from "@/game/field";
import { drawText, textWidth } from "@/components/pixelFont";

const W = 640, H = 480;
type Ctx = CanvasRenderingContext2D;
type Imgs = Record<string, HTMLImageElement>;
const NAMES = ["sky-meadow", "ground-meadow", "ledge-meadow", "hero-idle", "hero-walk", "hero-attack", "slime", "bat"];

function load(scale: number): Promise<Imgs> {
  return Promise.all(NAMES.map((n) => new Promise<[string, HTMLImageElement]>((res, rej) => {
    const i = new Image(); i.onload = () => res([n, i]); i.onerror = rej; i.src = `/art/pixel/${n}@${scale}.png`;
  }))).then((e) => Object.fromEntries(e));
}

export default function LookSample() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [scale, setScale] = useState(1);
  const [still, setStill] = useState(false);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    setScale(q.get("look") === "fine" ? 2 : 1);
    setStill(q.has("still"));
  }, []);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    let raf = 0, alive = true;
    load(scale).then((imgs) => {
      const t0 = performance.now();
      const frame = () => {
        if (!alive) return;
        const t = still ? 2.35 : (performance.now() - t0) / 1000;
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
        ctx.imageSmoothingEnabled = false;
        drawScene(ctx, imgs, t, scale, still);
        if (!still) raf = requestAnimationFrame(frame);
      };
      frame();
    });
    return () => { alive = false; cancelAnimationFrame(raf); };
  }, [scale, still]);

  return (
    <main className="min-h-screen bg-ink p-3 text-sm">
      <div className="mx-auto flex max-w-3xl flex-col gap-2">
        <div className="flex gap-2">
          <a className={`rounded px-2 py-1 ${scale === 1 ? "bg-gold text-ink" : "bg-panel-2"}`} href="/look-sample">A: chunky pixels</a>
          <a className={`rounded px-2 py-1 ${scale === 2 ? "bg-gold text-ink" : "bg-panel-2"}`} href="/look-sample?look=fine">B: fine pixels</a>
        </div>
        <canvas ref={ref} width={W * scale} height={H * scale} className="w-full rounded bg-black [image-rendering:pixelated]" />
        <p className="text-muted">Sample only. Hero, slimes and bat are your Canva art turned into pixel sprites.</p>
      </div>
    </main>
  );
}

const snap = (v: number, s: number) => Math.round(v * s) / s;
const px = (ctx: Ctx, c: string, x: number, y: number, w: number, h: number) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };

function sprite(ctx: Ctx, img: HTMLImageElement, s: number, cx: number, bottom: number, flip = false) {
  const w = img.width / s, h = img.height / s;
  const x = snap(cx - w / 2, s), y = snap(bottom - h, s);
  if (!flip) { ctx.drawImage(img, x, y, w, h); return; }
  ctx.save(); ctx.translate(x + w, y); ctx.scale(-1, 1); ctx.drawImage(img, 0, 0, w, h); ctx.restore();
}

function glow(ctx: Ctx, x: number, y: number, r: number, color: string, a: number) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color.replace("A", String(a))); g.addColorStop(1, color.replace("A", "0"));
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

function drawScene(ctx: Ctx, im: Imgs, t: number, s: number, still: boolean) {
  const camX = still ? 150 : 160 + Math.sin(t * 0.25) * 150;
  const grid = FIELDS[0];

  // 1. far sky, slowest
  px(ctx, "#2a2046", 0, 0, W, H);
  ctx.drawImage(im["sky-meadow"], snap(-camX * 0.2, s), 0, im["sky-meadow"].width / s, im["sky-meadow"].height / s);
  // 2. mid layer: dark pine ridge, a little faster
  drawRidge(ctx, camX * 0.45);
  // twinkling fireflies in the air
  for (let i = 0; i < 26; i++) {
    const fx = ((i * 97 + 40 - camX * 0.7) % (W + 40) + W + 40) % (W + 40) - 20;
    const fy = 120 + ((i * 53) % 260) + Math.sin(t * 1.3 + i) * 6;
    const a = 0.5 + 0.5 * Math.sin(t * 3 + i * 1.7);
    glow(ctx, fx, fy, 6, i % 3 ? "rgba(255,226,140,A)" : "rgba(255,150,220,A)", 0.35 * a);
    px(ctx, i % 3 ? "#ffe9a0" : "#ffb0e6", snap(fx, 1), snap(fy, 1), 1, 1);
  }

  ctx.save(); ctx.translate(-snap(camX, s), 0);
  // 3. ground, scrolls with the camera
  const g = im["ground-meadow"], gw = g.width / s, gh = g.height / s;
  for (let x = Math.floor(camX / gw) * gw; x < camX + W; x += gw) ctx.drawImage(g, x, GROUND_TOP, gw, gh);
  // ground decorations: glowing mushrooms and tufts
  for (let c = 0; c < grid[0].length; c++) {
    const h = (c * 2654435761) >>> 0;
    if (h % 5 === 0) drawMushroom(ctx, c * FTILE + (h >> 8) % 20, GROUND_TOP + 4, 0.8 + ((h >> 4) % 3) * 0.25, t + c);
  }
  // 4. one-way ledges
  for (let r = 0; r < grid.length - 2; r++) {
    let c = 0;
    while (c < grid[r].length) {
      if (grid[r][c] !== "-") { c++; continue; }
      let e = c; while (e + 1 < grid[r].length && grid[r][e + 1] === "-") e++;
      drawLedge(ctx, im["ledge-meadow"], s, c * FTILE, r * FTILE, (e - c + 1) * FTILE);
      c = e + 1;
    }
  }

  // 5. monsters
  const slimeB = (k: number) => Math.round(Math.abs(Math.sin(t * 3 + k)) * -3);
  const hit = still || (t % 2.4) > 1.9;
  monster(ctx, im.slime, s, 352, GROUND_TOP + slimeB(0) + (hit ? 0 : 0), "Green Slime", 0.62, hit);
  monster(ctx, im.slime, s, 560, 9 * FTILE + slimeB(1.4), "Green Slime", 1, false, true);
  monster(ctx, im.bat, s, 470 + Math.sin(t * 0.9) * 30, 214 + Math.sin(t * 4) * 5, "Gloom Bat", 0.85, false, Math.cos(t * 0.9) < 0);

  // 6. hero (walks in place, then swings)
  const swing = still || (t % 2.4) > 1.7;
  const heroImg = swing ? im["hero-attack"] : Math.floor(t * 5) % 2 ? im["hero-walk"] : im["hero-idle"];
  const hx = 300;
  px(ctx, "rgba(20,10,40,0.35)", hx - 12, GROUND_TOP - 2, 24, 3);
  glow(ctx, hx, GROUND_TOP - 22, 30, "rgba(90,230,255,A)", 0.16);
  sprite(ctx, heroImg, s, swing ? hx + 10 : hx, GROUND_TOP + 1);
  nameTag(ctx, "Samuel", hx, GROUND_TOP + 4, "#8ef6ff");
  if (hit) {
    const rise = still ? 8 : ((t % 2.4) - 1.9) * 40;
    drawText(ctx, "27", 352 - textWidth("27", 3) / 2, GROUND_TOP - 46 - rise, "#ffb84a", 3, "#3a1206");
  }
  ctx.restore();

  drawHud(ctx, t);
}

function drawRidge(ctx: Ctx, off: number) {
  // rolling dark hills with pine silhouettes; repeats every 320 px
  const base = 392;
  for (let k = -1; k < 4; k++) {
    const x0 = Math.round(k * 320 - (off % 320));
    ctx.fillStyle = "#2c2a55";
    for (let x = 0; x < 320; x += 2) {
      const y = base - 18 - Math.round(Math.sin((x / 320) * Math.PI * 2) * 10 + Math.sin((x / 320) * Math.PI * 6) * 4);
      ctx.fillRect(x0 + x, y, 2, H - y);
    }
    for (const [tx, th] of [[30, 46], [58, 34], [140, 52], [176, 38], [250, 44], [290, 30]]) pine(ctx, x0 + tx, base - 14, th);
  }
}

function pine(ctx: Ctx, x: number, bottom: number, h: number) {
  ctx.fillStyle = "#211f44";
  for (let i = 0; i < h; i += 2) {
    const w = Math.max(2, Math.round(((i % 12) + 4) * (i / h) * 0.9) * 2);
    ctx.fillRect(x - w / 2, bottom - h + i, w, 2);
  }
  ctx.fillRect(x - 1, bottom - 2, 3, 6);
}

function drawMushroom(ctx: Ctx, x: number, y: number, k: number, t: number) {
  const a = 0.25 + 0.1 * Math.sin(t * 2);
  glow(ctx, x, y - 6 * k, 16 * k, "rgba(255,140,210,A)", a);
  x = Math.round(x);
  const w = Math.round(10 * k / 2) * 2, h = Math.round(6 * k), c = Math.round(5 * k), cy = y - h - c + 1;
  px(ctx, "#f4e6d8", x - 1, y - h, 3, h); // stem
  px(ctx, "#2a1830", x - w / 2 - 1, cy - 1, w + 2, c + 2);
  px(ctx, "#ff8fcf", x - w / 2, cy, w, c);
  px(ctx, "#ffd0ec", x - w / 2 + 1, cy, w - 2, 1);
  px(ctx, "#fff4fb", x - 2, cy + 1, 2, 2);
}

function drawLedge(ctx: Ctx, img: HTMLImageElement, s: number, x: number, y: number, w: number) {
  const ih = img.height / s;
  // dirt underside with hanging roots
  px(ctx, "#1c1230", x - 1, y + 2, w + 2, ih + 8);
  px(ctx, "#6b3d46", x, y + ih - 2, w, 8);
  px(ctx, "#4e2a3a", x, y + ih + 4, w, 2);
  for (let i = 6; i < w - 4; i += 11) px(ctx, "#3b6a4a", x + i, y + ih + 6, 1, 3 + (i % 4));
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, ih); ctx.clip();
  for (let i = 0; i < w; i += img.width / s) ctx.drawImage(img, x + i, y, img.width / s, ih);
  ctx.restore();
  px(ctx, "rgba(255,255,255,0.25)", x, y, w, 1);
}

function monster(ctx: Ctx, img: HTMLImageElement, s: number, x: number, bottom: number, name: string, hp: number, hit: boolean, flip = false) {
  px(ctx, "rgba(20,10,40,0.35)", x - 10, bottom - 1, 20, 3);
  if (hit) { ctx.save(); ctx.globalAlpha = 0.9; }
  sprite(ctx, img, s, x, bottom, flip);
  if (hit) { ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.35; sprite(ctx, img, s, x, bottom, flip); ctx.restore(); }
  const top = bottom - img.height / s - 7;
  px(ctx, "#140c22", x - 13, top, 26, 4);
  px(ctx, "#5a1a2a", x - 12, top + 1, 24, 2);
  px(ctx, "#ff4f6a", x - 12, top + 1, Math.round(24 * hp), 2);
  nameTag(ctx, name, x, bottom + 3, "#ffffff");
}

function nameTag(ctx: Ctx, name: string, cx: number, y: number, color: string) {
  const w = textWidth(name) + 6;
  px(ctx, "rgba(16,10,32,0.75)", Math.round(cx - w / 2), y, w, 9);
  drawText(ctx, name, Math.round(cx - w / 2) + 3, y + 2, color);
}

function bar(ctx: Ctx, x: number, y: number, w: number, frac: number, fill: string, shine: string, label: string) {
  px(ctx, "#0c0818", x - 1, y - 1, w + 2, 9);
  px(ctx, "#2a2240", x, y, w, 7);
  px(ctx, fill, x, y, Math.round(w * frac), 7);
  px(ctx, shine, x, y, Math.round(w * frac), 2);
  drawText(ctx, label, x + 3, y + 1, "#ffffff", 1, "#0c0818");
}

function drawHud(ctx: Ctx, t: number) {
  // map name, top left
  px(ctx, "rgba(16,10,32,0.7)", 6, 6, 104, 15);
  px(ctx, "#c99a3a", 6, 6, 104, 1);
  drawText(ctx, "Pigeon Meadow", 12, 11, "#ffe7a8");
  // bottom status bar
  const y = H - 30;
  px(ctx, "#0c0818", 0, y - 1, W, 31);
  px(ctx, "#241a3e", 0, y, W, 30);
  px(ctx, "#3c2d63", 0, y, W, 1);
  px(ctx, "#c99a3a", 0, y + 1, W, 1);
  // level badge
  px(ctx, "#c99a3a", 6, y + 4, 34, 20); px(ctx, "#3a2410", 7, y + 5, 32, 18);
  drawText(ctx, "LV", 11, y + 8, "#ffe7a8"); drawText(ctx, "12", 11, y + 14, "#ffffff", 1);
  drawText(ctx, "Samuel", 46, y + 5, "#8ef6ff");
  drawText(ctx, "Swordsman", 46, y + 13, "#b9a8e0");
  bar(ctx, 96, y + 5, 150, 0.7, "#e8364f", "#ff8a9a", "HP 84/120");
  bar(ctx, 96, y + 16, 150, 0.45, "#3a6cf0", "#8ab0ff", "MP 27/60");
  // skill slots
  const icons = ["#9ef0ff", "#ffcf5a", "#ff7ab8", "#8affb0"];
  for (let i = 0; i < 4; i++) {
    const sx = 262 + i * 26;
    px(ctx, "#0c0818", sx - 1, y + 3, 24, 24); px(ctx, "#3c2d63", sx, y + 4, 22, 22); px(ctx, "#4c3a7c", sx, y + 4, 22, 1);
    px(ctx, icons[i], sx + 6, y + 9, 10, 10); px(ctx, "#ffffff", sx + 7, y + 10, 3, 3);
    if (i === 1) px(ctx, "rgba(10,6,20,0.65)", sx, y + 4, 22, 13); // cooling down
    drawText(ctx, String(i + 1), sx + 2, y + 20, "#ffe7a8", 1, "#0c0818");
  }
  drawText(ctx, "Coins 1240", 380, y + 6, "#ffd84a");
  drawText(ctx, "Rank E", 380, y + 15, "#b9a8e0");
  // menu buttons
  ["Skills", "Pets", "Jobs"].forEach((b, i) => {
    const bx = 470 + i * 56;
    px(ctx, "#c99a3a", bx, y + 6, 50, 17); px(ctx, "#3a2a5e", bx + 1, y + 7, 48, 15);
    drawText(ctx, b, bx + 25 - textWidth(b) / 2, y + 12, "#ffe7a8");
  });
  // exp bar along the very bottom
  px(ctx, "#0c0818", 0, H - 4, W, 4);
  px(ctx, "#e8c03a", 0, H - 3, Math.round(W * (0.62 + 0.01 * Math.sin(t))), 2);
  drawText(ctx, "EXP 62%", W - 34, y - 9, "#ffe7a8", 1, "#0c0818");
}

