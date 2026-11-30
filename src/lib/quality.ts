// Graphics quality for the 3D world: picked from the device, changeable in the MENU,
// and stepped down on its own when the game runs slowly (only while set to Auto).

export type Tier = "low" | "medium" | "high";
export type QualityChoice = "auto" | Tier;

export interface TierSettings {
  /** Highest pixel ratio drawn (a phone screen is often 3). */
  maxDpr: number;
  /** The soft neon glow pass. Off draws the scene straight to the screen. */
  bloom: boolean;
  /** Real shadows from the sun (the blob shadows under characters always show). */
  shadows: boolean;
  shadowMapSize: number;
  /** Smoothed edges. */
  antialias: boolean;
}

export const TIERS: Record<Tier, TierSettings> = {
  low: { maxDpr: 1, bloom: false, shadows: false, shadowMapSize: 512, antialias: false },
  medium: { maxDpr: 1.5, bloom: true, shadows: true, shadowMapSize: 1024, antialias: false },
  high: { maxDpr: 2, bloom: true, shadows: true, shadowMapSize: 2048, antialias: true },
};

export const TIER_ORDER: Tier[] = ["low", "medium", "high"];

export interface DeviceInfo {
  mobile: boolean;
  cores: number;
  /** GB, when the browser tells (Chrome only). */
  memory?: number;
  webgl2: boolean;
}

/** A first guess from what the browser tells about the device. */
export function guessTier(d: DeviceInfo): Tier {
  if (!d.webgl2) return "low";
  if (d.mobile) {
    // iPhones report few cores whatever the model, so phones start on medium and Auto drops to low if slow
    if (d.cores <= 2 || (d.memory !== undefined && d.memory <= 2)) return "low";
    return "medium";
  }
  if (d.cores <= 2 || (d.memory !== undefined && d.memory <= 2)) return "low";
  if (d.cores <= 4) return "medium";
  return "high";
}

export function readDevice(): DeviceInfo {
  const nav = navigator as Navigator & { deviceMemory?: number; userAgentData?: { mobile?: boolean } };
  const mobile = nav.userAgentData?.mobile ?? /Android|iPhone|iPad|iPod|Mobile/i.test(nav.userAgent);
  let webgl2 = false;
  try {
    webgl2 = !!document.createElement("canvas").getContext("webgl2");
  } catch {
    webgl2 = false;
  }
  return { mobile, cores: nav.hardwareConcurrency || 4, memory: nav.deviceMemory, webgl2 };
}

/**
 * Watches frame times. After a warm-up, if the average stays under `minFps` for a
 * whole window it says "step down", then waits a while before judging again.
 */
export class FpsWatch {
  private frames: number[] = [];
  private start = -1;
  private quietUntil = 0;
  constructor(
    private minFps = 28,
    private windowMs = 5000,
    private warmupMs = 4000,
    private cooldownMs = 8000,
  ) {}

  /** Call once a frame with the frame time in ms. Returns true when quality should go down a step. */
  tick(now: number, dtMs: number): boolean {
    if (this.start < 0) this.start = now;
    if (now - this.start < this.warmupMs || now < this.quietUntil) return false;
    if (dtMs > 0 && dtMs < 1000) this.frames.push(dtMs); // a hidden tab gives one huge gap: ignore it
    const total = this.frames.reduce((a, b) => a + b, 0);
    if (total < this.windowMs) return false;
    const fps = (this.frames.length * 1000) / total;
    this.frames = [];
    if (fps < this.minFps) {
      this.quietUntil = now + this.cooldownMs;
      return true;
    }
    return false;
  }

  /** Start over (after the quality changed). */
  reset(now: number) {
    this.frames = [];
    this.start = now;
    this.quietUntil = 0;
  }
}

export const stepDown = (t: Tier): Tier => TIER_ORDER[Math.max(0, TIER_ORDER.indexOf(t) - 1)];

// ---------- the player's choice, saved in this browser ----------

const KEY = "ub-quality";
const listeners = new Set<() => void>();

export function getQualityChoice(): QualityChoice {
  try {
    const v = window.localStorage.getItem(KEY);
    if (v === "low" || v === "medium" || v === "high" || v === "auto") return v;
  } catch {
    /* private window */
  }
  return "auto";
}

export function setQualityChoice(q: QualityChoice) {
  try {
    window.localStorage.setItem(KEY, q);
  } catch {
    /* private window */
  }
  for (const fn of listeners) fn();
}

export function onQualityChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** The tier to start with: the player's pick, or the device guess when on Auto. */
export function startTier(choice: QualityChoice, device: DeviceInfo): Tier {
  return choice === "auto" ? guessTier(device) : choice;
}
