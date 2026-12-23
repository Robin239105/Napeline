import { readFile } from "node:fs/promises";
import path from "node:path";
import { DATA_DIR } from "@/db";

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  if (!/^[a-f0-9]{32}\.webp$/.test(file)) return new Response("Not found", { status: 404 });
  const image = await readFile(path.join(/* turbopackIgnore: true */ DATA_DIR, "uploads", file)).catch(() => null);
  if (!image) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(image), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
