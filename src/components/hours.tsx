import { formatTime } from "@/lib/format";
import type { SettingsData } from "@/lib/settings-schema";
import { nowIn } from "@/lib/time";
import { weekdayOf } from "@/lib/time";

const NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONDAY_FIRST = [1, 2, 3, 4, 5, 6, 0];

export function Hours({ settings: s }: { settings: SettingsData }) {
  const today = weekdayOf(nowIn(s.timeZone).date);
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-8 gap-y-1.5 tabular-nums">
      {MONDAY_FIRST.map((d) => {
        const h = s.openingHours[d];
        return (
          <div key={d} className={`col-span-2 grid grid-cols-subgrid ${d === today ? "font-semibold" : ""}`}>
            <dt>{NAMES[d]}</dt>
            <dd>{h ? `${formatTime(h.open, s.locale)} to ${formatTime(h.close, s.locale)}` : "Closed"}</dd>
          </div>
        );
      })}
    </dl>
  );
}
