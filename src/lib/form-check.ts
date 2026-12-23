type Check = [ok: (value: string) => boolean, message: string];

const CHECKS: Record<string, Check> = {
  name: [(v) => v.length >= 2, "Please tell us your name"],
  email: [(v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Please check this email address"],
  phone: [(v) => /^[+()\d\s.-]{7,25}$/.test(v), "Please enter a phone number we can reach you on"],
  agreed: [(v) => v === "on", "Please confirm you've read the booking policy"],
  topic: [(v) => v !== "", "Please choose a topic"],
  body: [(v) => v.length >= 10, "Please add a little more detail"],
};

/** Messages for the named fields that aren't filled in properly, in the order given. */
export function checkForm(form: FormData, fields: (keyof typeof CHECKS)[]) {
  return Object.fromEntries(fields.filter((f) => !CHECKS[f][0](String(form.get(f) ?? "").trim())).map((f) => [f, CHECKS[f][1]]));
}
