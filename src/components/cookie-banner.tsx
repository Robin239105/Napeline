"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useConsent, writeConsent, type Consent } from "@/lib/consent";

const OPEN_EVENT = "napeline:cookie-settings";

export function CookieSettingsButton({ className }: { className?: string }) {
  return (
    <button type="button" className={className} onClick={() => dispatchEvent(new Event(OPEN_EVENT))}>
      Cookie settings
    </button>
  );
}

export function CookieBanner() {
  const consent = useConsent();
  const [reopened, setReopened] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const show = () => {
      setReopened(true);
      requestAnimationFrame(() => heading.current?.focus());
    };
    addEventListener(OPEN_EVENT, show);
    return () => removeEventListener(OPEN_EVENT, show);
  }, []);

  if (consent !== null && !reopened) return null;
  const choose = (value: Consent) => {
    writeConsent(value);
    setReopened(false);
  };
  return (
    <section aria-labelledby="cookie-title" className="fixed inset-x-3 bottom-3 z-50 max-w-md rounded-xl bg-white p-5 shadow-[0_12px_48px_rgb(38_9_15/0.28)] sm:right-5 sm:left-auto sm:bottom-5">
      <h2 id="cookie-title" ref={heading} tabIndex={-1} className="display text-2xl outline-none">Cookies, briefly</h2>
      <p className="mt-2 text-[0.95rem] text-mute">
        We use essential cookies to remember this choice. With your OK we also load an embedded map, which contacts OpenStreetMap. No ads, no tracking.{" "}
        <Link href="/legal/cookies" className="link text-ink">Read the details</Link>
      </p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button type="button" className="btn btn-line px-3" onClick={() => choose("essential")}>Essential only</button>
        <button type="button" className="btn btn-line px-3" onClick={() => choose("all")}>Allow maps</button>
      </div>
    </section>
  );
}
