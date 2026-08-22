"use client";
import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Apple } from "lucide-react";
import { useAuth } from "@/lib/auth/useAuth";

export default function OnboardingPage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && user) router.replace("/");
  }, [user, loading, router]);

  if (loading || user) return <div className="min-h-[60vh]" />;

  return (
    <div className="relative flex min-h-[80vh] flex-col items-center justify-center overflow-hidden px-6 text-center grain">
      <div className="absolute -top-32 left-1/2 -translate-x-1/2 h-72 w-[120%] rounded-full bg-accent/5 blur-[100px]" />
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 h-56 w-[110%] rounded-full bg-accent/10 blur-[90px]" />

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10"
      >
        <div className="flex items-baseline justify-center gap-1.5">
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tightest text-cream">TOUCHLINE</h1>
          <span className="h-2 w-2 rounded-full bg-accent" />
        </div>
        <p className="mt-3 text-soft">Premium Football Intelligence</p>

        <div className="mt-14 flex flex-col gap-3 w-full max-w-xs mx-auto">
          <Link
            href="/onboarding/signup"
            className="rounded-full bg-accent px-6 py-3.5 text-sm font-semibold text-ink hover:bg-accent-2 transition-colors"
          >
            Get Started
          </Link>
          <button className="flex items-center justify-center gap-2 rounded-full bg-ink-3 hairline px-6 py-3.5 text-sm font-medium text-cream hover:bg-graphite transition-colors">
            <Apple className="h-4 w-4" /> Continue with Apple
          </button>
          <Link href="/auth?mode=signin" className="mt-2 text-sm text-soft hover:text-cream transition-colors">
            Already have an account? <span className="text-accent font-medium">Sign in</span>
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
