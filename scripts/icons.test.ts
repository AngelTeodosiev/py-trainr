import { readFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { BACKGROUND, buildIco, maskableScale } from "./icons.mjs";

/** A square RGB image of the background color with a content square of `content` pixels. */
function image(size: number, content: { x: number; y: number; side: number }): Uint8Array {
  const pixels = new Uint8Array(size * size * 3);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const inside =
        x >= content.x &&
        x < content.x + content.side &&
        y >= content.y &&
        y < content.y + content.side;
      const i = (y * size + x) * 3;
      pixels.set(inside ? [253, 204, 2] : [BACKGROUND.r, BACKGROUND.g, BACKGROUND.b], i);
    }
  }
  return pixels;
}

describe("maskableScale", () => {
  it("keeps an image of background only at full size", () => {
    expect(maskableScale(image(10, { x: 0, y: 0, side: 0 }), 10, 3)).toBe(1);
  });

  it("does not grow content that already fits the safe zone", () => {
    expect(maskableScale(image(100, { x: 45, y: 45, side: 10 }), 100, 3)).toBe(1);
  });

  it("shrinks a full-size square so its corners touch the safe-zone circle", () => {
    // Corners at half the diagonal (√2 / 2) must move to radius 0.4.
    const scale = maskableScale(image(100, { x: 0, y: 0, side: 100 }), 100, 3);
    expect(scale).toBeCloseTo(0.4 / (Math.SQRT2 / 2), 3);
  });

  it("puts every content pixel of the real maskable icon inside the safe zone", async () => {
    const file = join(import.meta.dirname, "..", "public", "icons", "maskable-512.png");
    const { data, info } = await sharp(readFileSync(file))
      .raw()
      .toBuffer({ resolveWithObject: true });
    // A content-free margin outside the circle means the scale is already ≤ 1 for the output.
    expect(maskableScale(data, info.width, info.channels)).toBe(1);
  });
});

describe("buildIco", () => {
  it("writes an icon directory followed by the PNG data", () => {
    const pngs = [
      { size: 16, png: Buffer.from([1, 2, 3]) },
      { size: 256, png: Buffer.from([4, 5]) },
    ];
    const ico = buildIco(pngs);
    expect(ico.readUInt16LE(2)).toBe(1); // icon type
    expect(ico.readUInt16LE(4)).toBe(2); // image count
    expect(ico.readUInt8(6)).toBe(16); // first width
    expect(ico.readUInt8(6 + 16)).toBe(0); // 256 is written as 0
    const firstOffset = ico.readUInt32LE(6 + 12);
    expect(firstOffset).toBe(6 + 32);
    expect([...ico.subarray(firstOffset, firstOffset + 3)]).toEqual([1, 2, 3]);
    expect([...ico.subarray(ico.length - 2)]).toEqual([4, 5]);
  });
});
