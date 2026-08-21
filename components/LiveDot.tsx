"use client";

export default function LiveDot({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      <span className="relative flex h-1.5 w-1.5">
        <span className="absolute inline-flex h-full w-full rounded-full bg-live animate-ping opacity-60" />
        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-live" />
      </span>
      <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-live">Live</span>
    </span>
  );
}
