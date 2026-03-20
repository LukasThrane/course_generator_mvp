"use client";

import { Slide, Cue } from "@/lib/types";
import Image from "next/image";

interface SlideRendererProps {
  slide: Slide | undefined;
  activeCues: Cue[];
}

export default function SlideRenderer({ slide, activeCues }: SlideRendererProps) {
  if (!slide) {
    return (
      <div className="aspect-video bg-gray-950 flex items-center justify-center">
        <p className="text-gray-500 text-lg">No slide</p>
      </div>
    );
  }

  const bulletCues = activeCues.filter((c) => c.type === "bullet");
  const imageCues = activeCues.filter((c) => c.type === "image");

  return (
    <div className="aspect-video bg-gradient-to-br from-gray-950 via-gray-900 to-indigo-950 relative overflow-hidden flex">
      {/* Left: text content */}
      <div className="flex-1 flex flex-col justify-center px-12 py-10 z-10">
        {/* Slide title */}
        <h2 className="text-3xl font-bold text-white mb-8 leading-tight">
          {slide.title}
        </h2>

        {/* Bullet points — animate in as cues fire */}
        <ul className="space-y-3">
          {bulletCues.map((cue, i) => (
            <li
              key={i}
              className="flex items-start gap-3 animate-fadeIn"
              style={{ animationDelay: "0ms" }}
            >
              <span className="mt-1.5 w-2 h-2 rounded-full bg-indigo-400 flex-shrink-0" />
              <span className="text-gray-200 text-lg leading-snug">
                {cue.content}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* Right: image panel */}
      <div className="w-72 flex-shrink-0 flex flex-col items-center justify-center gap-4 px-6 py-8">
        {imageCues.length > 0 ? (
          imageCues.map((cue, i) => (
            <div
              key={i}
              className="w-full aspect-video rounded-xl overflow-hidden bg-gray-800 animate-fadeIn relative"
            >
              <Image
                src={`https://source.unsplash.com/640x360/?${encodeURIComponent(cue.content)}`}
                alt={cue.content}
                fill
                className="object-cover"
                unoptimized
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
              <p className="absolute bottom-2 left-2 right-2 text-xs text-gray-300 truncate">
                {cue.content}
              </p>
            </div>
          ))
        ) : (
          /* Decorative background placeholder */
          <div className="w-full aspect-video rounded-xl bg-gray-800/40 border border-gray-700/40 flex items-center justify-center">
            <svg
              className="w-16 h-16 text-gray-700"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1}
                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
          </div>
        )}
      </div>

      {/* Subtle grid overlay */}
      <div
        className="absolute inset-0 opacity-5 pointer-events-none"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }}
      />
    </div>
  );
}
