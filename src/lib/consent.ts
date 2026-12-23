import { useSyncExternalStore } from "react";

const COOKIE = "napeline_consent";
const CHANGED = "napeline:consent";
export type Consent = "all" | "essential";

export function writeConsent(value: Consent) {
  const secure = location.protocol === "https:" ? "; secure" : "";
  document.cookie = `${COOKIE}=${value}; path=/; max-age=${180 * 86_400}; samesite=lax${secure}`;
  dispatchEvent(new Event(CHANGED));
}

function readConsent(): Consent | null {
  const value = document.cookie.match(new RegExp(`(?:^|; )${COOKIE}=([^;]*)`))?.[1];
  return value === "all" || value === "essential" ? value : null;
}

function subscribe(onChange: () => void) {
  addEventListener(CHANGED, onChange);
  return () => removeEventListener(CHANGED, onChange);
}

/** The visitor's choice, null before they make one, undefined until the browser has looked. */
export const useConsent = () => useSyncExternalStore<Consent | null | undefined>(subscribe, readConsent, () => undefined);
