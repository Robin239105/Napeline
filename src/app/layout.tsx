import type { Metadata, Viewport } from "next";
import { Hanken_Grotesk, Ysabeau } from "next/font/google";
import { siteUrl } from "@/lib/payments";
import "./globals.css";

const ysabeau = Ysabeau({ subsets: ["latin", "latin-ext"], variable: "--font-ysabeau", display: "swap" });
const hanken = Hanken_Grotesk({ subsets: ["latin", "latin-ext"], variable: "--font-hanken", display: "swap" });

// Every page reads live salon data from a local database, so nothing is frozen at build time.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "Napeline | Hair, barber and beauty", template: "%s | Napeline" },
  applicationName: "Napeline",
  openGraph: { siteName: "Napeline", locale: "en_GB", type: "website" },
  twitter: { card: "summary_large_image" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = { themeColor: "#5a0f22" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className={`${ysabeau.variable} ${hanken.variable}`}>
      <body>{children}</body>
    </html>
  );
}
