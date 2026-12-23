import "server-only";
import { headers } from "next/headers";

const hits = new Map<string, number[]>();

/** Sliding window in memory, which is enough because one process serves the site. */
export async function allow(action: string, limit: number, windowMs: number) {
  const ip = (await headers()).get("x-forwarded-for")?.split(",").at(-1)?.trim() ?? "local";
  const key = `${action}:${ip}`;
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  const ok = recent.length < limit;
  if (ok) recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) for (const [k, times] of hits) if (now - times.at(-1)! > 3_600_000) hits.delete(k);
  return ok;
}
