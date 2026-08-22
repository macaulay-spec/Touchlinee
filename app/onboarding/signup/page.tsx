"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ChevronLeft, Eye, EyeOff } from "lucide-react";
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

export default function SignupPage() {
  const router = useRouter();
  const auth = useFirebaseAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (auth.firebaseEnabled) {
        await auth.signUp(email, password, name);
      } else {
        const r = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password, displayName: name }),
        });
        const j = await r.json();
        if (!j.status) {
          setError(j.error || "Something went wrong");
          setBusy(false);
          return;
        }
      }
      router.push("/onboarding/teams");
    } catch (err: any) {
      const msg = err?.message || "Could not create your account. Try again.";
      setError(friendlyFirebaseError(msg));
      setBusy(false);
    }
  }

  return (
    <div className="animate-fade-in mx-auto max-w-sm px-6 pt-10">
      <Link href="/onboarding" className="inline-flex items-center gap-1 text-sm text-soft hover:text-cream mb-8 transition-colors">
        <ChevronLeft className="h-4 w-4" /> Back
      </Link>

      <h1 className="text-3xl font-bold tracking-tightest text-cream">Create your account</h1>
      <p className="mt-2 text-sm text-soft">Set up Touchline to follow your teams and competitions.</p>

      <form onSubmit={submit} className="mt-8 space-y-4">
        <Field label="Full name">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Alex Johnson"
            className="tl-input"
            autoComplete="name"
          />
        </Field>
        <Field label="Email">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="tl-input"
            autoComplete="email"
          />
        </Field>
        <Field label="Password">
          <div className="relative">
            <input
              type={show ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="tl-input pr-10"
              autoComplete="new-password"
            />
            <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-soft hover:text-cream">
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </Field>

        {error && <p className="text-sm text-live">{error}</p>}

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-full bg-accent px-6 py-3.5 text-sm font-semibold text-ink hover:bg-accent-2 transition-colors disabled:opacity-60"
        >
          {busy ? "Creating…" : "Create account"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-soft">
        Already have an account?{" "}
        <Link href="/auth?mode=signin" className="text-accent font-medium">Sign in</Link>
      </p>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm text-soft-2">{label}</span>
      {children}
    </label>
  );
}
