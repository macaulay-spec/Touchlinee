import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center px-6">
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">404</p>
      <h1 className="mt-3 text-3xl font-bold tracking-tightest text-cream">Page not found</h1>
      <p className="mt-2 max-w-sm text-sm text-soft">The page you're looking for went offside.</p>
      <Link href="/" className="mt-6 rounded-full bg-ink-3 hairline px-5 py-2.5 text-sm font-medium text-cream hover:bg-graphite transition-colors">
        Back to Touchline
      </Link>
    </div>
  );
}
