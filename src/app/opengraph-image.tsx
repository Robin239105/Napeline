import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { getSettings } from "@/lib/settings";

export const alt = "Hair, barber and beauty. Good hair, right down to the nape.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpengraphImage() {
  const [font, photo] = await Promise.all([
    readFile(path.join(process.cwd(), "src/assets/ysabeau-600.ttf")),
    readFile(path.join(process.cwd(), "public/images/hero.jpg"), "base64"),
  ]);
  const { salonName } = getSettings();
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: "#5a0f22", color: "white", fontFamily: "Ysabeau" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 760, padding: 64 }}>
          <div style={{ display: "flex", alignItems: "center", fontSize: 52 }}>
            <svg width="56" height="56" viewBox="0 0 40 40" fill="none" style={{ marginRight: 18 }}>
              <path d="M7 5v30M33 5v30" stroke="white" strokeWidth="5" />
              <path d="M4.5 7.5C23 7.5 17 32.5 35.5 32.5" stroke="#ff5a70" strokeWidth="5" />
            </svg>
            {salonName}
          </div>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 104, lineHeight: 0.95, letterSpacing: -3 }}><span>Good hair,</span><span>right down</span><span>to the nape</span></div>
          <div style={{ display: "flex", fontSize: 36, color: "#c9dcea" }}>Hair, barber and beauty. Book online.</div>
        </div>
        <img alt="" src={`data:image/jpeg;base64,${photo}`} width={440} height={630} style={{ objectFit: "cover", objectPosition: "40% 70%" }} />
      </div>
    ),
    { ...size, fonts: [{ name: "Ysabeau", data: font, weight: 600 }] },
  );
}
