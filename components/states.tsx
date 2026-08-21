"use client";
import { motion } from "framer-motion";
import { RefreshCw } from "lucide-react";

export function SkeletonBlock({ className = "" }: { className?: string }) {
  return <div className={`rounded-xl bg-ink-3 hairline animate-pulse ${className}`} />;
}

export function MatchListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center justify-between px-5 py-4 bg-ink-2 hairline rounded-2xl">
          <div className="flex items-center gap-3">
            <SkeletonBlock className="h-9 w-9 rounded-full" />
            <SkeletonBlock className="h-4 w-24" />
          </div>
          <SkeletonBlock className="h-6 w-10" />
          <div className="flex items-center gap-3">
            <SkeletonBlock className="h-4 w-24" />
            <SkeletonBlock className="h-9 w-9 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  subtitle,
  action,
  onAction,
  icon,
}: {
  title: string;
  subtitle: string;
  action?: string;
  onAction?: () => void;
  icon?: React.ReactNode;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center text-center px-6 py-16"
    >
      {icon && <div className="mb-4 text-soft">{icon}</div>}
      <h3 className="text-lg font-semibold text-cream">{title}</h3>
      <p className="mt-1.5 max-w-xs text-sm text-soft leading-relaxed">{subtitle}</p>
      {action && (
        <button
          onClick={onAction}
          className="mt-5 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-ink bg-accent hover:bg-accent-2 transition-colors"
        >
          {action}
        </button>
      )}
    </motion.div>
  );
}

export function ErrorState({
  title = "Something went offside",
  subtitle = "We couldn't load this content. Check your connection and try again.",
  onRetry,
}: {
  title?: string;
  subtitle?: string;
  onRetry?: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center text-center px-6 py-16"
    >
      <h3 className="text-lg font-semibold text-cream">{title}</h3>
      <p className="mt-1.5 max-w-xs text-sm text-soft leading-relaxed">{subtitle}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-5 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-cream bg-ink-3 hairline hover:bg-graphite transition-colors"
        >
          <RefreshCw className="h-4 w-4" /> Try again
        </button>
      )}
    </motion.div>
  );
}

export function StaleNote({ ago }: { ago?: number }) {
  if (!ago) return null;
  const secs = Math.max(0, Math.round((Date.now() - ago) / 1000));
  return (
    <p className="text-[11px] text-soft/70 mt-3">
      Updated {secs < 2 ? "just now" : `${secs}s ago`} · cached
    </p>
  );
}
