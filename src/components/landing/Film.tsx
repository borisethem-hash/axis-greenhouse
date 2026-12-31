"use client";

import { Pause, Play } from "lucide-react";
import { useRef, useState } from "react";
import { useI18n } from "@/lib/store/prefs";

export function Film() {
  const { t } = useI18n();
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(true);
  const toggle = () => {
    const v = video.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => setPlaying(false));
    else v.pause();
  };
  return (
    <div className="relative min-h-72 lg:min-h-105">
      <video ref={video} className="absolute inset-0 size-full object-cover" autoPlay muted loop playsInline poster="/media/hero-poster.webp" aria-label={t("home.videoAlt")} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}>
        <source src="/media/hero-greenhouses.mp4" type="video/mp4" />
      </video>
      <button type="button" onClick={toggle} aria-label={t(playing ? "home.pauseVideo" : "home.playVideo")} className="absolute right-4 bottom-4 grid size-11 place-items-center rounded-full bg-white text-forest shadow hover:bg-mist sm:right-8">{playing ? <Pause size={18} /> : <Play size={18} />}</button>
    </div>
  );
}
