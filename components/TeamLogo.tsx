"use client";
import Image from "next/image";
import { useState } from "react";

// A small deterministic color per team name so the fallback crest is always
// branded and never a bare gray circle.
function teamColor(name: string): string {
  const palettes = [
    "#e20520", "#1a5cd6", "#0a0a0b", "#3f9e2b", "#f2a900", "#8a2be2",
    "#d11317", "#144992", "#990000", "#2e7d32", "#0067b1", "#7a1fa2",
  ];
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return palettes[h % palettes.length];
}

export default function TeamLogo({
  src,
  name,
  size = 40,
  color,
  className = "",
}: {
  src: string | null | undefined;
  name: string;
  size?: number;
  color?: string | null;
  className?: string;
}) {
  const [broken, setBroken] = useState(false);
  const bg = color || teamColor(name);

  if (!src || broken) {
    const initials = name.replace(/[^A-Za-z ]/g, "").split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "TL";
    return (
      <div
        className={`rounded-full flex items-center justify-center font-semibold text-white shrink-0 ${className}`}
        style={{ width: size, height: size, fontSize: size * 0.34, background: bg, boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.18)" }}
        aria-label={name}
      >
        {initials}
      </div>
    );
  }
  return (
    <Image
      src={src}
      alt={name}
      width={size}
      height={size}
      className={`object-contain rounded-full shrink-0 ${className}`}
      style={{ width: size, height: size }}
      onError={() => setBroken(true)}
      unoptimized
    />
  );
}
