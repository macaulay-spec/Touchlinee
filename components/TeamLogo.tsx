"use client";
import Image from "next/image";
import { useState } from "react";

export default function TeamLogo({
  src,
  name,
  size = 40,
  className = "",
}: {
  src: string | null | undefined;
  name: string;
  size?: number;
  className?: string;
}) {
  const [broken, setBroken] = useState(false);
  if (!src || broken) {
    const initials = name.replace(/[^A-Za-z ]/g, "").split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "TL";
    return (
      <div
        className={`rounded-full flex items-center justify-center bg-ink-3 hairline text-soft-2 font-semibold ${className}`}
        style={{ width: size, height: size, fontSize: size * 0.34 }}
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
      className={`object-contain rounded-full ${className}`}
      style={{ width: size, height: size }}
      onError={() => setBroken(true)}
      unoptimized
    />
  );
}
