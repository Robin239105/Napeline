"use client";

import { Combobox } from "@base-ui/react/combobox";
import { Select } from "@base-ui/react/select";
import { Check, ChevronDown, Search } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

export type Option = { value: string; label: string; group?: string };

export type DropdownProps = {
  name?: string;
  options: Option[];
  /** Pass `value` to control it, or `defaultValue` to let it keep its own. */
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  /** Adds a search box, for lists too long to scroll. */
  search?: string;
  id?: string;
  className?: string;
  "aria-label"?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
};

/** Holds the value for a custom control: submits it with the form, and follows the form when it resets. */
export function useFormValue({ value, defaultValue = "", onChange }: { value?: string; defaultValue?: string; onChange?: (value: string) => void }) {
  const [own, setOwn] = useState(defaultValue);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const form = input.current?.form;
    const reset = () => setOwn(defaultValue);
    form?.addEventListener("reset", reset);
    return () => form?.removeEventListener("reset", reset);
  }, [defaultValue]);

  const set = useCallback((next: string) => {
    setOwn(next);
    onChange?.(next);
    // Hidden inputs never report changes themselves, and forms listen for them.
    input.current?.dispatchEvent(new Event("input", { bubbles: true }));
  }, [onChange]);

  return { value: value ?? own, set, input };
}

export const triggerClass = "field flex items-center justify-between gap-2 text-left data-popup-open:border-oxblood";
export const popupClass =
  "origin-(--transform-origin) rounded-xl border border-line bg-white text-ink shadow-[0_18px_50px_-12px_rgb(38_9_15/0.35)] transition-[opacity,scale] duration-150 ease-comb data-starting-style:scale-97 data-starting-style:opacity-0 data-ending-style:scale-97 data-ending-style:opacity-0";
const listClass = "max-h-[min(22rem,var(--available-height))] overflow-y-auto overscroll-contain scroll-py-2 p-1.5";
const itemClass =
  "flex min-h-11 cursor-pointer items-center justify-between gap-4 rounded-lg px-3 py-2 leading-snug outline-none select-none data-highlighted:bg-sky-soft data-selected:font-semibold data-selected:text-oxblood";
const groupClass = "display px-3 pt-3 pb-1 text-lg text-oxblood";

const tick = <Check aria-hidden="true" size={18} className="shrink-0 text-red" />;
const chevron = <ChevronDown aria-hidden="true" size={20} className="shrink-0 transition-transform duration-200 in-data-popup-open:rotate-180" />;

function grouped(options: Option[]) {
  const groups = new Map<string, Option[]>();
  for (const option of options) groups.set(option.group ?? "", [...(groups.get(option.group ?? "") ?? []), option]);
  return [...groups];
}

export function Dropdown({ name, options, value: controlled, defaultValue, onChange, placeholder = "Choose one", search, className = "", ...trigger }: DropdownProps) {
  const { value, set, input } = useFormValue({ value: controlled, defaultValue, onChange });
  const selected = options.find((o) => o.value === value) ?? null;
  const label = <span className={`min-w-0 truncate ${selected ? "" : "text-mute"}`}>{selected?.label ?? placeholder}</span>;
  const hidden = <input ref={input} type="hidden" name={name} value={value} />;

  if (search) {
    return (
      <Combobox.Root items={options} value={selected} onValueChange={(option) => option && set(option.value)} isItemEqualToValue={(a, b) => a.value === b.value}>
        <Combobox.Trigger {...trigger} className={`${triggerClass} ${className}`}>{label}{chevron}</Combobox.Trigger>
        {hidden}
        <Combobox.Portal>
          <Combobox.Positioner sideOffset={6} align="start" className="z-60 outline-none">
            <Combobox.Popup aria-label={search} className={`${popupClass} w-(--anchor-width) max-w-(--available-width)`}>
              <div className="flex items-center gap-2 border-b border-line px-4">
                <Search aria-hidden="true" size={18} className="shrink-0 text-mute" />
                <Combobox.Input placeholder={search} aria-label={search} className="min-h-12 w-full bg-transparent outline-none placeholder:text-mute" />
              </div>
              <Combobox.Empty><p className="px-4 py-4 text-mute">Nothing matches. Try fewer letters.</p></Combobox.Empty>
              <Combobox.List className={`${listClass} empty:hidden`}>
                {(option: Option) => (
                  <Combobox.Item key={option.value} value={option} className={itemClass}>
                    <span>{option.label}</span><Combobox.ItemIndicator>{tick}</Combobox.ItemIndicator>
                  </Combobox.Item>
                )}
              </Combobox.List>
            </Combobox.Popup>
          </Combobox.Positioner>
        </Combobox.Portal>
      </Combobox.Root>
    );
  }

  return (
    <Select.Root items={options} value={value} onValueChange={(next) => set(next ?? "")} modal={false}>
      <Select.Trigger {...trigger} className={`${triggerClass} ${className}`}>{label}{chevron}</Select.Trigger>
      {hidden}
      <Select.Portal>
        <Select.Positioner sideOffset={6} align="start" alignItemWithTrigger={false} className="z-60 outline-none">
          <Select.Popup className={`${popupClass} min-w-(--anchor-width) max-w-(--available-width)`}>
            <Select.List className={listClass}>
              {grouped(options).map(([group, items]) => {
                const rows = items.map((option) => (
                  <Select.Item key={option.value} value={option.value} label={option.label} className={itemClass}>
                    <Select.ItemText>{option.label}</Select.ItemText><Select.ItemIndicator>{tick}</Select.ItemIndicator>
                  </Select.Item>
                ));
                return group ? <Select.Group key={group}><Select.GroupLabel className={groupClass}>{group}</Select.GroupLabel>{rows}</Select.Group> : rows;
              })}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
}
