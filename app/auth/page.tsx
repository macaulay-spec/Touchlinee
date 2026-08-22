"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { ChevronLeft, Eye, EyeOff } from "lucide-react";
import { useAuth } from "@/lib/auth/useAuth";
import { useFirebaseAuth } from "@/lib/firebase/auth";

function friendlyFirebaseError(msg: string): string {
  const m = msg.toLowerCase();
  if (m.includes("email-already")) return "That email is already registered.";
  if (m.includes("invalid-email")) return "Enter a valid email address.";
  if (m.includes("weak-password")) return "Password must be at least 6 characters.";
  if (m.includes("network")) return "Network error. Check your connection.";
  if (m.includes("user-not-found") || m.includes("wrong-password") || m.includes("invalid-credential")) return "Incorrect email or password.";
  return msg;
}

function AuthInner() {
  const router = useRouter();
  const params = useSearchParams();
  const mode = params.get("mode") === "signin" ? "signin" : "signup";
  const { user, loading } = useAuth();
  const fb = useFirebaseAuth();
  const signedIn = user ?? fb.user;

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && signedIn) router.replace("/");
  }, [signedIn, loading, router]);

  if (loading || signedIn) return <div className="min-h-[60vh]" />;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (fb.firebaseEnabled) {
        if (mode === "signin") await fb.signIn(email, password);
        else await fb.signUp(email, password, name);
      } else {
        const path = mode === "signin" ? "/api/auth/login" : "/api/auth/register";
        const body =
          mode === "signin" ? { email, password } : { email, password, displayName: name };
        const r = await fetch(path, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const j = await r.json();
        if (!j.status) {
          setError(j.error || "Something went wrong");
          setBusy(false);
          return;
        }
      }
      router.push("/");
    } catch (err: any) {
      setError(friendlyFirebaseError(err?.message || "Something went wrong"));
      setBusy(false);
    }
  }

  const isSignin = mode === "signin";

  return (
    <div className="animate-fade-in mx-auto max-w-sm px-6 pt-10">
      <Link href="/onboarding" className="inline-flex items-center gap-1 text-sm text-soft hover:text-cream transition-colors">
        <ChevronLeft className="h-4 w-4" /> Back
      </Link>

      <h1 className="mt-8 text-3xl font-bold tracking-tightest text-cream">
        {isSignin ? "Welcome back" : "Create your account"}
      </h1>
      <p className="mt-2 text-sm text-soft">
        {isSignin ? "Sign in to continue to Touchline." : "Set up Touchline to follow your teams."}
      </p>

      <form onSubmit={submit} className="mt-8 space-y-4">
        {!isSignin && (
          <label className="block">
            <span className="mb-1.5 block text-sm text-soft-2">Full name</span>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Alex Johnson" className="tl-input" />
          </label>
        )}
        <label className="block">
          <span className="mb-1.5 block text-sm text-soft-2">Email</span>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="tl-input" autoComplete="email" />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm text-soft-2">Password</span>
          <div className="relative">
            <input
              type={show ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="tl-input pr-10"
              autoComplete={isSignin ? "current-password" : "new-password"}
            />
            <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-soft hover:text-cream">
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </label>

        {isSignin && (
          <div className="text-right">
            <button type="button" className="text-xs text-soft hover:text-cream transition-colors">Forgot password?</button>
          </div>
        )}

        {error && <p className="text-sm text-live">{error}</p>}

        <button type="submit" disabled={busy} className="w-full rounded-full bg-accent px-6 py-3.5 text-sm font-semibold text-ink hover:bg-accent-2 transition-colors disabled:opacity-60">
          {busy ? "Please wait…" : isSignin ? "Sign in" : "Create account"}
        </button>
      </form>

      <div className="my-6 flex items-center gap-3 text-xs text-soft">
        <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
      </div>
      <button
        onClick={async () => {
          setError("");
          setBusy(true);
          try {
            if (fb.firebaseEnabled) await fb.signInWithGoogle();
            router.push("/");
          } catch (err: any) {
            setError(friendlyFirebaseError(err?.message || "Google sign-in failed"));
          } finally {
            setBusy(false);
          }
        }}
        disabled={busy}
        className="w-full rounded-full bg-ink-3 hairline px-6 py-3 text-sm font-medium text-cream hover:bg-graphite transition-colors disabled:opacity-60"
      >
        Continue with Google
      </button>

      <p className="mt-6 text-center text-sm text-soft">
        {isSignin ? "Don't have an account?" : "Already have an account?"}{" "}
        <Link href={isSignin ? "/auth?mode=signup" : "/auth?mode=signin"} className="text-accent font-medium">
          {isSignin ? "Sign up" : "Sign in"}
        </Link>
      </p>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense fallback={null}>
      <AuthInner />
    </Suspense>
  );
}
