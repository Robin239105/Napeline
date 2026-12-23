import { ArrowDown, ArrowUp } from "lucide-react";
import { ActionButton } from "./form";
import type { FormState } from "./form-state";

const style = "grid size-11 place-items-center hover:bg-sky-soft disabled:opacity-30";

export function OrderButtons({ id, name, first, last, move }: { id: number; name: string; first: boolean; last: boolean; move: (id: number, step: -1 | 1) => Promise<FormState> }) {
  return (
    <span className="flex shrink-0">
      <ActionButton action={move.bind(null, id, -1)} disabled={first} aria-label={`Move ${name} up`} className={style}><ArrowUp aria-hidden size={18} /></ActionButton>
      <ActionButton action={move.bind(null, id, 1)} disabled={last} aria-label={`Move ${name} down`} className={style}><ArrowDown aria-hidden size={18} /></ActionButton>
    </span>
  );
}
