/** An N whose diagonal is a single lock of hair, set between two barber-pole stems. */
export function LogoMark({ className, strand = "var(--color-red)" }: { className?: string; strand?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true" fill="none">
      <path d="M7 5v30M33 5v30" stroke="currentColor" strokeWidth="5" />
      <path d="M4.5 7.5C23 7.5 17 32.5 35.5 32.5" stroke={strand} strokeWidth="5" />
    </svg>
  );
}

export function Logo({ name, strand }: { name: string; strand?: string }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark className="size-7" strand={strand} />
      <span className="display text-[1.7rem] leading-none">{name}</span>
    </span>
  );
}
