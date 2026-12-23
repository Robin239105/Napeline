import type { Metadata } from "next";
import { ActionForm, Field, Select } from "@/components/admin/form";
import { OpeningDay } from "@/components/admin/opening-day";
import { PageHeader, Section } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth";
import { mailConfigured } from "@/lib/mail";
import { paymentMode } from "@/lib/payments";
import { getSettings } from "@/lib/settings";
import { toHHMM } from "@/lib/time";
import { updateSettings } from "../../_actions/salon";

export const metadata: Metadata = { title: "Settings" };

const PAYMENTS = {
  stripe: "Deposits are taken with Stripe.",
  demo: "Practice mode. The website shows a pretend payment page and no money moves. Add a Stripe key to take real deposits.",
  none: "No payment provider. Bookings are confirmed at once and paid for in the salon.",
};
const DAYS = [[1, "Monday"], [2, "Tuesday"], [3, "Wednesday"], [4, "Thursday"], [5, "Friday"], [6, "Saturday"], [0, "Sunday"]] as const;

export default async function SettingsPage() {
  await requireUser("owner");
  const s = getSettings();
  const zones = Intl.supportedValuesOf("timeZone");
  const currencyNames = new Intl.DisplayNames(["en"], { type: "currency" });
  return (
    <>
      <PageHeader title="Settings" />
      <Section title="Payments and email" className="mb-6">
        <dl className="grid gap-x-8 gap-y-4 md:grid-cols-2 [&_dt]:font-medium">
          <div><dt>Payments</dt><dd>{PAYMENTS[paymentMode()]}</dd></div>
          <div><dt>Email</dt><dd>{mailConfigured() ? "Connected. Confirmations and reminders are being sent." : "Not connected. Confirmations and reminders are recorded on each booking but not sent."}</dd></div>
        </dl>
        <p className="mt-4 text-sm text-mute">Whoever looks after your website sets these up on the server.</p>
      </Section>
      <ActionForm action={updateSettings} submit="Save settings">
        <div className="grid items-start gap-6 xl:grid-cols-2">
          <Section title="The salon">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Salon name" name="salonName" defaultValue={s.salonName} className="sm:col-span-2" />
              <Field label="Announcement" name="announcement" defaultValue={s.announcement} hint="A line across the top of the website. Leave empty for none." className="sm:col-span-2" />
              <Field label="Email" name="email" type="email" defaultValue={s.email} />
              <Field label="Phone" name="phone" type="tel" defaultValue={s.phone} />
            </div>
          </Section>
          <Section title="Opening hours">
            <p className="mb-3 text-sm text-mute">Nobody can be booked outside these, whatever their own hours say.</p>
            <div className="divide-y divide-line border-y border-line">
              {DAYS.map(([day, name]) => {
                const hours = s.openingHours[day];
                return <OpeningDay key={day} day={day} name={name} open={hours !== null} opens={toHHMM(hours?.open ?? 540)} closes={toHHMM((hours?.close ?? 1080) % 1440)} />;
              })}
            </div>
          </Section>
          <Section title="Booking rules">
            <div className="grid items-start gap-4 sm:grid-cols-2">
              <Field label="Deposit (%)" name="depositPercent" inputMode="numeric" defaultValue={s.depositPercent} hint="Share of the total taken online. 0 for no deposit." />
              <Field label="Free cancellation (hours before)" name="cancelWindowHours" inputMode="numeric" defaultValue={s.cancelWindowHours} hint="Later than this, clients lose the deposit." />
              <Field label="Shortest notice (minutes)" name="leadMinutes" inputMode="numeric" defaultValue={s.leadMinutes} hint="For online bookings. The desk can book any free time." />
              <Field label="How far ahead (days)" name="maxAdvanceDays" inputMode="numeric" defaultValue={s.maxAdvanceDays} hint="For online bookings." />
              <Field label="Reminders (hours before)" name="reminderHours" defaultValue={s.reminderHours.join(", ")} hint="Up to four, separated by commas. Applies to new bookings." className="sm:col-span-2" />
            </div>
          </Section>
          <Section title="Address">
            <div className="grid items-start gap-4 sm:grid-cols-2">
              <Field label="Street" name="street" defaultValue={s.street} className="sm:col-span-2" />
              <Field label="Town or city" name="city" defaultValue={s.city} />
              <Field label="Postcode" name="postcode" defaultValue={s.postcode} />
              <Field label="Country code" name="country" maxLength={2} defaultValue={s.country} hint="Two letters, like GB." className="sm:col-span-2" />
              <Field label="Latitude" name="latitude" inputMode="text" defaultValue={s.latitude} hint="Places the pin on the map." />
              <Field label="Longitude" name="longitude" inputMode="text" defaultValue={s.longitude} />
            </div>
          </Section>
          <Section title="Region">
            <div className="grid items-start gap-4 sm:grid-cols-2">
              <Select
                label="Time zone" name="timeZone" defaultValue={s.timeZone} search="Search time zones" className="sm:col-span-2"
                options={(zones.includes(s.timeZone) ? zones : [s.timeZone, ...zones]).map((zone) => ({ value: zone, label: zone.replaceAll("_", " ") }))}
              />
              <Select
                label="Currency" name="currency" defaultValue={s.currency} search="Search currencies" hint="Changes the symbol only. Check your prices afterwards."
                options={Intl.supportedValuesOf("currency").map((code) => ({ value: code, label: `${code}, ${currencyNames.of(code)}` }))}
              />
              <Field label="Date and number style" name="locale" defaultValue={s.locale} hint="A code like en-GB, en-US or fr-FR." />
            </div>
          </Section>
          <Section title="Social links">
            <div className="grid gap-4">
              <Field label="Instagram" name="instagram" type="url" defaultValue={s.instagram} />
              <Field label="TikTok" name="tiktok" type="url" defaultValue={s.tiktok} />
              <Field label="Facebook" name="facebook" type="url" defaultValue={s.facebook} />
              <Field label="Pinterest" name="pinterest" type="url" defaultValue={s.pinterest} />
              <Field label="YouTube" name="youtube" type="url" defaultValue={s.youtube} hint="Leave any of these empty to hide its icon." />
            </div>
          </Section>
        </div>
      </ActionForm>
    </>
  );
}
