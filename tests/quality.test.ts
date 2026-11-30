import { describe, expect, it } from "vitest";
import { FpsWatch, guessTier, startTier, stepDown, TIERS } from "@/lib/quality";

describe("graphics quality", () => {
  it("guesses a tier from the device", () => {
    expect(guessTier({ mobile: false, cores: 8, webgl2: true })).toBe("high");
    expect(guessTier({ mobile: false, cores: 4, webgl2: true })).toBe("medium");
    expect(guessTier({ mobile: true, cores: 8, memory: 6, webgl2: true })).toBe("medium");
    expect(guessTier({ mobile: true, cores: 4, webgl2: true })).toBe("medium");
    expect(guessTier({ mobile: true, cores: 2, webgl2: true })).toBe("low");
    expect(guessTier({ mobile: true, cores: 8, memory: 2, webgl2: true })).toBe("low");
    expect(guessTier({ mobile: false, cores: 16, webgl2: false })).toBe("low");
  });

  it("uses the player's pick over the guess", () => {
    const phone = { mobile: true, cores: 2, webgl2: true };
    expect(startTier("auto", phone)).toBe("low");
    expect(startTier("high", phone)).toBe("high");
  });

  it("phones never draw more than 1.5x pixels and low has no glow", () => {
    expect(TIERS.medium.maxDpr).toBeLessThanOrEqual(1.5);
    expect(TIERS.low.bloom).toBe(false);
    expect(TIERS.low.maxDpr).toBe(1);
    expect(TIERS.high.bloom).toBe(true);
  });

  it("steps down one tier at a time and stops at low", () => {
    expect(stepDown("high")).toBe("medium");
    expect(stepDown("medium")).toBe("low");
    expect(stepDown("low")).toBe("low");
  });

  const run = (w: FpsWatch, fps: number, from: number, ms: number) => {
    const dt = 1000 / fps;
    let hits = 0;
    for (let t = from; t < from + ms; t += dt) if (w.tick(t, dt)) hits++;
    return hits;
  };

  it("asks to step down only when slow for a whole window after warm-up", () => {
    const w = new FpsWatch(28, 5000, 4000, 8000);
    expect(run(w, 60, 0, 20000)).toBe(0); // smooth: never
    const slow = new FpsWatch(28, 5000, 4000, 8000);
    expect(run(slow, 3, 0, 3900)).toBe(0); // still warming up
    expect(run(slow, 20, 4000, 5200)).toBe(1); // a slow window
    expect(run(slow, 20, 9200, 7000)).toBe(0); // cooling down
  });

  it("ignores the long gap from a hidden tab", () => {
    const w = new FpsWatch(28, 5000, 0, 8000);
    expect(w.tick(0, 5000)).toBe(false);
    expect(run(w, 60, 1, 6000)).toBe(0);
  });
});
