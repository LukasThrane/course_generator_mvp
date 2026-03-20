"use client";

import { useRef, useState } from "react";
import { Slide } from "@/lib/types";

interface ProgressBarProps {
  currentTime: number;
  duration: number;
  slides: Slide[];
  onSeek: (globalTs: number) => void;
}

export default function ProgressBar({
  currentTime,
  duration,
  slides,
  onSeek,
}: ProgressBarProps) {
  const barRef = useRef<HTMLDivElement>(null);
  const [hovering, setHovering] = useState(false);
  const [hoverTime, setHoverTime] = useState(0);

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  const getTimeFromEvent = (e: React.MouseEvent) => {
    const bar = barRef.current;
    if (!bar || duration === 0) return 0;
    const rect = bar.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    return ratio * duration;
  };

  const handleClick = (e: React.MouseEvent) => {
    onSeek(getTimeFromEvent(e));
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    setHoverTime(getTimeFromEvent(e));
  };

  // Calculate slide boundary positions
  let accum = 0;
  const boundaries: { pct: number; label: string }[] = [];
  for (let i = 0; i < slides.length - 1; i++) {
    accum += slides[i].duration_seconds ?? 0;
    boundaries.push({
      pct: duration > 0 ? (accum / duration) * 100 : 0,
      label: slides[i + 1].title,
    });
  }

  return (
    <div
      ref={barRef}
      className="relative h-2 bg-gray-700 rounded-full cursor-pointer group"
      onClick={handleClick}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
    >
      {/* Filled progress */}
      <div
        className="absolute inset-y-0 left-0 bg-indigo-500 rounded-full transition-all duration-75"
        style={{ width: `${progress}%` }}
      />

      {/* Scrubber thumb */}
      <div
        className="absolute top-1/2 -translate-y-1/2 w-3 h-3 bg-white rounded-full shadow opacity-0 group-hover:opacity-100 transition-opacity"
        style={{ left: `calc(${progress}% - 6px)` }}
      />

      {/* Slide boundaries */}
      {boundaries.map((b, i) => (
        <div
          key={i}
          className="absolute top-0 bottom-0 w-0.5 bg-gray-500 opacity-60"
          style={{ left: `${b.pct}%` }}
          title={b.label}
        />
      ))}

      {/* Hover tooltip */}
      {hovering && (
        <div
          className="absolute -top-8 bg-gray-800 text-white text-xs px-2 py-1 rounded pointer-events-none -translate-x-1/2 whitespace-nowrap"
          style={{
            left: `${duration > 0 ? (hoverTime / duration) * 100 : 0}%`,
          }}
        >
          {formatTime(hoverTime)}
        </div>
      )}
    </div>
  );
}

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}
