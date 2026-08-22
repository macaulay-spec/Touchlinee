"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, Radio } from "lucide-react";
import { SkeletonBlock } from "@/components/states";
import NativeHlsPlayer from "./NativeHlsPlayer";

interface StreamData {
  available: boolean;
  data: {
    embedUrl: string | null;
    streams: Array<{ source: string; m3u8: string | null; proxyUrl: string | null }>;
  } | null;
}

export default function WatchClient({ id }: { id: string }) {
  const [state, setState] = useState<{ loading: boolean; stream: StreamData | null }>({ loading: true, stream: null });

  useEffect(() => {
    let active = true;
    fetch(`/api/streams/${id}`)
      .then((r) => r.json())
      .then((j) => active && setState({ loading: false, stream: j }))
      .catch(() => active && setState({ loading: false, stream: null }));
    return () => {
      active = false;
    };
  }, [id]);

  if (state.loading) {
    return (
      <div className="pt-6">
        <SkeletonBlock className="aspect-video w-full rounded-3xl" />
      </div>
    );
  }

  const data = state.stream?.data;
  const streams = data?.streams ?? [];
  const m3u8 = streams.find((s) => s.m3u8)?.m3u8 ?? null;
  const embed = data?.embedUrl ?? (m3u8 ? null : streams[0]?.proxyUrl ?? null);

  return (
    <div className="animate-fade-in pt-6">
      <Link href={`/matches/${id}`} className="inline-flex items-center gap-1 text-sm text-soft hover:text-cream transition-colors mb-6">
        <ChevronLeft className="h-4 w-4" /> Match Center
      </Link>

      {m3u8 ? (
        <div className="overflow-hidden rounded-3xl bg-black shadow-lift">
          <NativeHlsPlayer src={m3u8} />
        </div>
      ) : embed ? (
        <div className="overflow-hidden rounded-3xl bg-black shadow-lift">
          <iframe
            src={embed}
            className="aspect-video w-full"
            allowFullScreen
            allow="autoplay; fullscreen; picture-in-picture"
            sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
            title="Match stream"
          />
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center text-center rounded-3xl bg-ink-2 hairline px-6 py-20">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-ink-3 hairline mb-5">
            <Radio className="h-7 w-7 text-soft" strokeWidth={1.5} />
          </div>
          <h1 className="text-2xl font-bold tracking-tightest text-cream">Live Match</h1>
          <p className="mt-2 max-w-sm text-sm text-soft leading-relaxed">
            Streaming isn't available for this match right now. An authorized stream has not been provided for this fixture.
          </p>
          <Link
            href={`/matches/${id}`}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-ink-3 hairline px-5 py-2.5 text-sm font-medium text-cream hover:bg-graphite transition-colors"
          >
            Follow the live timeline instead
          </Link>
        </div>
      )}
    </div>
  );
}
