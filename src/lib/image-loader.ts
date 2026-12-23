"use client";

/** Points at the ready-made AVIF copies from scripts/photo-sizes.mjs, so the host never has to convert a photo. */
export default function imageLoader({ src, width }: { src: string; width: number }) {
  return src.replace(/^\/images\/(.+)\.\w+$/, `/images/sized/${width}/$1.avif`);
}
