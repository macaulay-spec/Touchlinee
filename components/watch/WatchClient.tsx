"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, Radio, Play, Maximize, Volume2, Settings, Captions } from "lucide-react";
import { SkeletonBlock } from "@/components/states";

interface StreamData {
  available: boolean;
  data: { embedUrl: string | null; streams: Array<{ source: string; m3u8: string | null; proxyUrl: string | null }> } | null;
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

  const available = state.stream?.available && state.stream?.data?.streams?.length;

  return (
    <div className="animate-fade-in pt-6">
      <Link href={`/matches/${id}`} className="inline-flex items-center gap-1 text-sm text-soft hover:text-cream transition-colors mb-6">
        <ChevronLeft className="h-4 w-4" /> Match Center
      </Link>

      {available ? (
        <div className="overflow-hidden rounded-3xl bg-black shadow-lift">
          <div className="relative aspect-video bg-ink">
            <video
              className="absolute inset-0 h-full w-full"
              controls
              playsInline
              src={state.stream!.data!.streams[0].m3u8 ?? undefined}
              poster=""
            />
            {/* fallback hint for browsers without native HLS */}
            {!state.stream!.data!.streams[0].m3u8 && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-center px-6">
                <Play className="h-8 w-8 text-soft" />
                <p className="text-sm text-soft">A stream is authorized. If it doesn't autoplay, check your browser.</p>
              </div>
            )}
            {/* Controls chrome (native controls used; this is a design surface) */}
            <div className="absolute bottom-3 right-4 flex items-center gap-3 text-cream/70">
              <Settings className="h-5 w-5" strokeWidth={1.5} />
              <Captions className="h-5 w-5" strokeWidth={1.5} />
              <Volume2 className="h-5 w-5" strokeWidth={1.5} />
              <Maximize className="h-5 w-5" strokeWidth={1.5} />
            </div>
          </div>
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
