import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { DATA_DIR } from "@/db";
import { currentUser } from "@/lib/auth";

const MAX_BYTES = 8 * 1024 * 1024;
const FORMATS = new Set(["jpeg", "png", "webp", "heif"]);
const fail = (status: number, error: string) => Response.json({ error }, { status });

function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  return origin !== null && URL.canParse(origin) && new URL(origin).host === host;
}

/** Stops reading as soon as the limit is passed, whatever Content-Length claims. */
async function readLimited(body: ReadableStream<Uint8Array>) {
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of body as unknown as AsyncIterable<Uint8Array>) {
    size += chunk.length;
    if (size > MAX_BYTES) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

/** The request body is the image file itself. */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return fail(403, "This upload was blocked.");
  const user = await currentUser();
  if (!user) return fail(401, "Please sign in again.");
  // Only owners edit the pages that carry photos.
  if (user.role !== "owner") return fail(403, "Only owners can add photos.");
  if (!request.body) return fail(400, "Please choose a photo.");
  const input = await readLimited(request.body);
  if (!input) return fail(413, "That photo is over 8 MB. Please choose a smaller one.");

  let output: Buffer;
  try {
    const image = sharp(input);
    if (!FORMATS.has((await image.metadata()).format)) throw new Error("Unsupported format");
    // Re-encoding drops location and camera data; rotate() first bakes in the phone's orientation.
    output = await image.rotate().resize(2000, 2000, { fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
  } catch {
    return fail(415, "We couldn't read that file as a photo. Use a JPG, PNG, WebP or AVIF.");
  }
  const dir = path.join(/* turbopackIgnore: true */ DATA_DIR, "uploads");
  const name = `${randomBytes(16).toString("hex")}.webp`;
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(/* turbopackIgnore: true */ dir, name), output, { flag: "wx" });
  return Response.json({ path: `/media/${name}` });
}
