"use client";
import { useEffect, useRef, useState } from "react";
import Hls from "hls.js";
import { Loader2, Maximize, PictureInPicture2, Settings } from "lucide-react";

export default function NativeHlsPlayer({ src }: { src: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src) return;
    setError(false);
    let hls: Hls | null = null;

    if (Hls.isSupported()) {
      hls = new Hls({ enableWorker: true, lowLatencyMode: true });
      hls.loadSource(src);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        video.play().catch(() => {});
      });
      hls.on(Hls.Events.ERROR, (_e, data) => {
        if (data.fatal) setError(true);
      });
    } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
      // Safari native HLS
      video.src = src;
      video.play().catch(() => {});
    } else {
      setError(true);
    }

    return () => {
      if (hls) hls.destroy();
    };
  }, [src]);

  function toggleFullscreen() {
    containerRef.current?.requestFullscreen?.().catch(() => {});
  }
  async function togglePip() {
    try {
      if (document.pictureInPictureElement) await document.exitPictureInPicture();
      else await videoRef.current?.requestPictureInPicture?.();
    } catch {
      /* not supported */
    }
  }

  return (
    <div ref={containerRef} className="relative aspect-video bg-black">
      <video ref={videoRef} className="absolute inset-0 h-full w-full" controls playsInline />
      {error && (
        <div className="absolute inset-0 flex items-center justify-center px-6 text-center">
          <p className="text-sm text-soft">This stream couldn't play in your browser. Try a different source.</p>
        </div>
      )}

      {/* Premium control chrome overlay (native controls remain for play/seek) */}
      <div className="pointer-events-none absolute bottom-3 right-4 flex items-center gap-3 text-cream/70">
        <Settings className="h-5 w-5" strokeWidth={1.5} />
        <button onClick={togglePip} className="pointer-events-auto hover:text-cream transition-colors" aria-label="Picture in picture">
          <PictureInPicture2 className="h-5 w-5" strokeWidth={1.5} />
        </button>
        <button onClick={toggleFullscreen} className="pointer-events-auto hover:text-cream transition-colors" aria-label="Fullscreen">
          <Maximize className="h-5 w-5" strokeWidth={1.5} />
        </button>
      </div>
      {!error && <Loader2 className="absolute left-4 top-3 h-4 w-4 animate-spin text-cream/60" />}
    </div>
  );
}
