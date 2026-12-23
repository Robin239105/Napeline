/** What every admin action returns to its form. `fields` maps input names to a plain-language problem. */
export type FormState = { ok?: string; error?: string; fields?: Record<string, string> };
export type FormAction = (prev: FormState, data: FormData) => Promise<FormState>;
