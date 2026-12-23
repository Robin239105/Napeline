import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Napeline", short_name: "Napeline", description: "Hair, barber and beauty. Book online.",
    start_url: "/", display: "standalone", background_color: "#f3f6f8", theme_color: "#5a0f22",
    icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }, { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }],
  };
}
