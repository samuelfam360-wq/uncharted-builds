// Tiny 3x5 pixel font for text drawn on the game canvas (names, numbers, the status bar).
type Ctx = CanvasRenderingContext2D;
const G: Record<string, string> = {
  "0": "111101101101111", "1": "010110010010111", "2": "111001111100111", "3": "111001111001111", "4": "101101111001001",
  "5": "111100111001111", "6": "111100111101111", "7": "111001010010010", "8": "111101111101111", "9": "111101111001111",
  A: "010101111101101", B: "110101110101110", C: "011100100100011", D: "110101101101110", E: "111100110100111",
  F: "111100110100100", G: "011100101101011", H: "101101111101101", I: "111010010010111", J: "001001001101010",
  K: "101101110101101", L: "100100100100111", M: "101111111101101", N: "110101101101101", O: "010101101101010",
  P: "110101110100100", Q: "010101101110011", R: "110101110101101", S: "011100010001110", T: "111010010010010",
  U: "101101101101111", V: "101101101101010", W: "101101111111101", X: "101101010101101", Y: "101101010010010",
  Z: "111001010100111", " ": "000000000000000", ".": "000000000000010", ":": "000010000010000", "/": "001001010100100",
  "-": "000000111000000", "+": "000010111010000", "%": "101001010100101", "!": "010010010000010", "'": "010010000000000",
};

export const textWidth = (text: string, size = 1) => Math.max(0, text.length * 4 * size - size);

// Draws text with its top-left at (x, y). outline draws a 1-pixel dark border so it reads on any background.
export function drawText(ctx: Ctx, text: string, x: number, y: number, color: string, size = 1, outline?: string) {
  const t = text.toUpperCase();
  const paint = (ox: number, oy: number, col: string) => {
    ctx.fillStyle = col;
    for (let i = 0; i < t.length; i++) {
      const g = G[t[i]] ?? G[" "];
      for (let b = 0; b < 15; b++) if (g[b] === "1") ctx.fillRect(Math.round(x) + ox + (i * 4 + (b % 3)) * size, Math.round(y) + oy + Math.floor(b / 3) * size, size, size);
    }
  };
  if (outline) for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]]) paint(ox, oy, outline);
  paint(0, 0, color);
}
