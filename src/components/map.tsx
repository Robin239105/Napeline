"use client";

import { useConsent, writeConsent } from "@/lib/consent";

/** The embedded map contacts a third party, so it waits for consent. */
export function SalonMap({ latitude, longitude, address }: { latitude: number; longitude: number; address: string }) {
  const show = useConsent() === "all";
  const box = [longitude - 0.006, latitude - 0.0028, longitude + 0.006, latitude + 0.0028].join(",");
  const link = `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=17/${latitude}/${longitude}`;
  return (
    <div>
      <div className="grid min-h-[26rem] place-items-center bg-sky">
        {show ? (
          <iframe title={`Map showing ${address}`} loading="lazy" className="size-full min-h-[26rem] border-0" src={`https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(box)}&layer=mapnik&marker=${latitude}%2C${longitude}`} />
        ) : (
          <div className="max-w-sm p-6 text-center"><p>The map comes from OpenStreetMap, which will see your IP address if we load it.</p><button type="button" className="btn btn-red mt-4" onClick={() => writeConsent("all")}>Show the map</button></div>
        )}
      </div>
      <p className="mt-3"><a href={link} target="_blank" rel="noopener noreferrer" className="link">Open in OpenStreetMap</a></p>
    </div>
  );
}
