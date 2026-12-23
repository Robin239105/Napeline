/*
 * Makes the recoloured hair for the home page's "try a colour" section from look-3.jpg.
 * Each file holds only the hair, transparent elsewhere, and lies exactly over the photo.
 * Run again after changing a shade: node scripts/hair-shades.mjs
 */
import sharp from "sharp";

const W = 1100, H = 1540;
const SHADES = {
  // shadow, middle, light
  copper: ["#2a0c05", "#a5431a", "#f6b27a"],
  honey: ["#33200f", "#b5834a", "#fbe6bd"],
  cherry: ["#1f0309", "#8a1026", "#ee7a86"],
  rose: ["#3a1a22", "#c9808c", "#ffe3e2"],
};

const photo = sharp("public/images/look-3.jpg").resize(W, H, { fit: "cover" });
const rgb = await photo.clone().removeAlpha().raw().toBuffer();
const n = W * H;
const lum = new Float32Array(n);
for (let i = 0; i < n; i++) lum[i] = (0.3 * rgb[i * 3] + 0.59 * rgb[i * 3 + 1] + 0.11 * rgb[i * 3 + 2]) / 255;

// Hair is far darker than the wall, skin and shirt. Keep the one big dark shape, which drops the eyes and brows.
const solid = new Uint8Array(n);
for (let i = 0; i < n; i++) solid[i] = lum[i] < 0.36 ? 1 : 0;
const label = new Int32Array(n);
let best = 0, bestSize = 0, next = 0;
const stack = new Int32Array(n);
for (let s = 0; s < n; s++) {
  if (!solid[s] || label[s]) continue;
  let top = 0, size = 0;
  stack[top++] = s; label[s] = ++next;
  while (top) {
    const p = stack[--top], x = p % W;
    size++;
    for (const q of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p - W, p + W]) if (q >= 0 && q < n && solid[q] && !label[q]) { label[q] = next; stack[top++] = q; }
  }
  if (size > bestSize) { bestSize = size; best = next; }
}
const seed = Buffer.alloc(n);
for (let i = 0; i < n; i++) seed[i] = label[i] === best ? 255 : 0;
const gray = (pixels, sigma) => sharp(pixels, { raw: { width: W, height: H, channels: 1 } }).blur(sigma).extractChannel(0).raw().toBuffer();
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// Face and neck, drawn by hand on a 600px wide copy: shadows there are as dark as the hair.
const face = "M246 206 L262 184 L290 174 L322 172 L344 184 L359 208 L368 240 L366 290 L356 335 L340 372 L318 392 L300 396 L262 380 L250 350 L238 315 L236 260 Z";
const neck = "M222 366 L240 362 L262 382 L300 397 L326 394 L318 425 L316 470 L318 520 L304 600 L292 640 L272 585 L248 520 L226 455 Z";
const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 600 840"><rect width="600" height="840"/><path fill="#fff" d="${face}${neck}"/></svg>`);
const skin = await sharp(svg).extractChannel(0).blur(3).raw().toBuffer();
const near = await gray(seed, 6);
const far = await gray(seed, 22);
const deep = await gray(seed, 11);
// Average tone of the solid hair nearby, for edge pixels that are half wall or skin and would glow.
const toned = Buffer.alloc(n);
for (let i = 0; i < n; i++) toned[i] = seed[i] ? lum[i] * 255 : 0;
const tonedNear = await gray(toned, 6);
const alpha = Buffer.alloc(n);
const tone = new Float32Array(n);
for (let i = 0; i < n; i++) {
  // Skin is strongly warm even in shadow; this hair is close to grey.
  const warm = smooth(0.17, 0.27, (rgb[i * 3] - rgb[i * 3 + 2]) / 255);
  const inside = smooth(215, 252, deep[i]) * (1 - warm);
  const wall = 1 - smooth(0.45, 0.58, Math.floor(i / W) / H);
  const edge = near[i] > 3 ? tonedNear[i] / near[i] : lum[i];
  tone[i] = inside * lum[i] + (1 - inside) * Math.min(lum[i], edge * (1.1 + 0.3 * wall));
  const dark = 1 - smooth(0.25 + 0.05 * wall, 0.43 + 0.27 * wall, lum[i]);
  // Fine hair along the forehead takes colour too, fading out gently instead of stopping at a line.
  const x = (i % W) / W, y = Math.floor(i / W) / H;
  const hairline = smooth(0.34, 0.38, x) * (1 - smooth(0.6, 0.64, x)) * (1 - smooth(0.2, 0.25, y));
  const baby = hairline * smooth(15, 110, far[i]) * (1 - smooth(0.3, 0.6, lum[i]));
  alpha[i] = 255 * Math.max(smooth(2, 60, near[i]) * Math.max(inside, dark * (1 - warm)) * (1 - skin[i] / 255), baby);
}

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
for (const [name, stops] of Object.entries(SHADES)) {
  const [a, b, c] = stops.map(hex);
  const out = Buffer.alloc(n * 4);
  for (let i = 0; i < n; i++) {
    const t = Math.min(1, Math.max(0, (tone[i] - 0.03) / 0.44)) ** 0.72;
    for (let k = 0; k < 3; k++) out[i * 4 + k] = t < 0.5 ? a[k] + (b[k] - a[k]) * t * 2 : b[k] + (c[k] - b[k]) * (t * 2 - 1);
    out[i * 4 + 3] = alpha[i];
  }
  await sharp(out, { raw: { width: W, height: H, channels: 4 } }).webp({ quality: 80, alphaQuality: 85 }).toFile(`public/images/shades/${name}.webp`);
}

// A real curl in each colour for the buttons.
const curl = { left: 170, top: 640, width: 220, height: 420 };
for (const name of ["natural", ...Object.keys(SHADES)]) {
  const full = await photo.clone().composite(name === "natural" ? [] : [{ input: `public/images/shades/${name}.webp` }]).png().toBuffer();
  await sharp(full).extract(curl).resize(110, 210).webp({ quality: 80 }).toFile(`public/images/shades/${name}-curl.webp`);
}
