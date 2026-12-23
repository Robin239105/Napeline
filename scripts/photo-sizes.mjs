/*
 * Makes an AVIF copy of every photo in public/images at each width the site asks for.
 * Run after adding or replacing a photo: npm run photos
 */
import { mkdir, readdir, rm } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import widths from "../src/lib/image-widths.json" with { type: "json" };

const FROM = "public/images", TO = "public/images/sized";

await rm(TO, { recursive: true, force: true });
const photos = (await readdir(FROM, { recursive: true })).filter((f) => /\.(jpe?g|png|webp)$/i.test(f));
for (const photo of photos) {
  await Promise.all(widths.map(async (width) => {
    const out = path.join(TO, String(width), photo.replace(/\.\w+$/, ".avif"));
    await mkdir(path.dirname(out), { recursive: true });
    await sharp(path.join(FROM, photo)).resize({ width, withoutEnlargement: true }).avif({ quality: 52, effort: 4 }).toFile(out);
  }));
}
console.log(`${photos.length} photos, ${widths.length} sizes each`);
