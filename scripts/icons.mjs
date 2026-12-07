// Builds every icon the app serves from the brand logo, so the icons can be rebuilt when the logo
// changes: `npm run icons`. The logo itself is final and is never redrawn; this only scales it.
//
// Source: brand/py-trainr-logo.png (square, solid background #001B3D).
// Output: public/icons/ (committed, served as is).
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE = join(root, "brand", "py-trainr-logo.png");
const OUT = join(root, "public", "icons");

/** The logo background, also the manifest's background and theme color. */
export const BACKGROUND = { r: 0x00, g: 0x1b, b: 0x3d };

/** A maskable icon must keep its content inside a centered circle of 80 % of the size. */
const SAFE_ZONE_RADIUS = 0.4;
/** A pixel counts as logo content when its color is further than this from the background. */
const CONTENT_THRESHOLD = 48;

/**
 * The largest scale (â‰¤ 1) at which every content pixel of a square RGB image, centered on the
 * background, lies inside the maskable safe zone.
 * @param {Buffer} pixels raw RGB(A) data
 * @param {number} size width and height in pixels
 * @param {number} channels 3 or 4
 */
export function maskableScale(pixels, size, channels) {
  const center = (size - 1) / 2;
  let maxDistance = 0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * channels;
      const distance = Math.hypot(
        pixels[i] - BACKGROUND.r,
        pixels[i + 1] - BACKGROUND.g,
        pixels[i + 2] - BACKGROUND.b,
      );
      if (distance <= CONTENT_THRESHOLD) continue;
      // Use the pixel corner furthest from the center.
      const dx = Math.abs(x - center) + 0.5;
      const dy = Math.abs(y - center) + 0.5;
      maxDistance = Math.max(maxDistance, Math.hypot(dx, dy) / size);
    }
  }
  return maxDistance === 0 ? 1 : Math.min(1, SAFE_ZONE_RADIUS / maxDistance);
}

/**
 * A Windows .ico file that holds PNG images (supported since Windows Vista and by every browser).
 * @param {{ size: number, png: Buffer }[]} images
 */
export function buildIco(images) {
  const header = Buffer.alloc(6 + 16 * images.length);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach(({ size, png }, index) => {
    const entry = 6 + 16 * index;
    header.writeUInt8(size >= 256 ? 0 : size, entry); // width (0 means 256)
    header.writeUInt8(size >= 256 ? 0 : size, entry + 1); // height
    header.writeUInt8(0, entry + 2); // no palette
    header.writeUInt8(0, entry + 3); // reserved
    header.writeUInt16LE(1, entry + 4); // color planes
    header.writeUInt16LE(32, entry + 6); // bits per pixel
    header.writeUInt32LE(png.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += png.length;
  });
  return Buffer.concat([header, ...images.map(({ png }) => png)]);
}

const png = (image) =>
  image.png({ compressionLevel: 9, palette: true, quality: 90, effort: 10 }).toBuffer();
const resized = (size) => png(sharp(SOURCE).resize(size, size, { kernel: "lanczos3" }));

async function main() {
  await mkdir(OUT, { recursive: true });
  const source = sharp(SOURCE);
  const { width, height } = await source.metadata();
  if (width !== height) throw new Error(`The logo must be square, got ${width} Ã— ${height}`);

  const files = {
    "icon-192.png": await resized(192),
    "icon-512.png": await resized(512),
    "apple-touch-icon-180.png": await resized(180),
    "favicon-32.png": await resized(32),
    "favicon-16.png": await resized(16),
    // Small copies for the top bar (32 px at 2Ã—) and the home page.
    "logo-64.png": await resized(64),
    "logo-256.png": await resized(256),
  };

  // Maskable: the whole logo shrunk into the safe zone, centered on the logo background.
  const { data, info } = await source.raw().toBuffer({ resolveWithObject: true });
  const scale = maskableScale(data, info.width, info.channels);
  const MASKABLE = 512;
  const inner = Math.floor(MASKABLE * scale);
  const logo = await sharp(SOURCE).resize(inner, inner, { kernel: "lanczos3" }).toBuffer();
  files["maskable-512.png"] = await png(
    sharp({
      create: { width: MASKABLE, height: MASKABLE, channels: 3, background: BACKGROUND },
    }).composite([{ input: logo, gravity: "center" }]),
  );

  files["favicon.ico"] = buildIco(
    await Promise.all([16, 32, 48].map(async (size) => ({ size, png: await resized(size) }))),
  );

  for (const [name, buffer] of Object.entries(files)) {
    await writeFile(join(OUT, name), buffer);
    console.log(`${name.padEnd(26)} ${(buffer.length / 1024).toFixed(1).padStart(6)} KB`);
  }
  console.log(`Maskable logo scale: ${(scale * 100).toFixed(1)} % (safe zone radius 40 %).`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await main();
}
