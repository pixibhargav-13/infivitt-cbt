import Image from "next/image";

export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="28 44 198 216" className={className} aria-hidden>
      <polygon points="44,158 193,67 121,148" fill="#66C6EE" />
      <polygon points="221,49 221,256 127,151" fill="#009FD9" />
      <polygon points="34,172 120,156 211,251" fill="#0047BA" />
    </svg>
  );
}

/** Full brand logo (artwork) — use on white surfaces. */
export function LogoFull({ className = "h-8 w-auto" }: { className?: string }) {
  return <Image src="/infivitt-logo.jpg" alt="Infivitt" width={1200} height={300} className={className} priority />;
}

/** Mark + wordmark lockup for coloured surfaces. */
export function LogoLockup({ light = false, sub = "CBT" }: { light?: boolean; sub?: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className={`grid h-10 w-10 place-items-center rounded-xl ${light ? "bg-white" : "bg-brand-50"}`}>
        <LogoMark className="h-7 w-7" />
      </span>
      <div className="leading-tight">
        <div className={`text-[19px] font-extrabold tracking-tight ${light ? "text-white" : "text-brand-600"}`}>Infivitt</div>
        <div className={`text-[10px] font-semibold uppercase tracking-[0.22em] ${light ? "text-sky-brand" : "text-cyan-brand"}`}>{sub}</div>
      </div>
    </div>
  );
}
