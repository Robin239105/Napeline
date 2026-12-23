/** Readable by the server too, so the banner never flashes for people who already chose. */
export const CONSENT_COOKIE = "napeline_consent";
export const CONSENT_EVENT = "napeline:consent";
export type Consent = "all" | "essential";

export function writeConsent(value: Consent) {
  const secure = location.protocol === "https:" ? "; secure" : "";
  document.cookie = `${CONSENT_COOKIE}=${value}; path=/; max-age=${180 * 86_400}; samesite=lax${secure}`;
  dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: value }));
}
