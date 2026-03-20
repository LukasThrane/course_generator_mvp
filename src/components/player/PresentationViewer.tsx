"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import type { Slide } from "@/lib/types";

interface PresentationViewerProps {
  slides: Slide[];
  classTitle: string;
}

export default function PresentationViewer({ slides, classTitle }: PresentationViewerProps) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [visibleBullets, setVisibleBullets] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [showNotes, setShowNotes] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const slide = slides[currentSlide];
  const totalBullets = slide?.bullets?.length ?? 0;
  const allBulletsVisible = visibleBullets >= totalBullets;

  const totalSteps = slides.reduce((sum, s) => sum + (s.bullets?.length ?? 0) + 1, 0);
  const currentStep = slides
    .slice(0, currentSlide)
    .reduce((sum, s) => sum + (s.bullets?.length ?? 0) + 1, 0) + visibleBullets;
  const progress = totalSteps > 0 ? (currentStep / totalSteps) * 100 : 0;

  const advanceOne = useCallback(() => {
    if (!slide) return;

    if (visibleBullets < totalBullets) {
      setVisibleBullets((v) => v + 1);
    } else if (currentSlide < slides.length - 1) {
      setCurrentSlide((s) => s + 1);
      setVisibleBullets(0);
    } else {
      setIsPlaying(false);
    }
  }, [slide, visibleBullets, totalBullets, currentSlide, slides.length]);

  useEffect(() => {
    if (!isPlaying) {
      if (timerRef.current) clearTimeout(timerRef.current);
      return;
    }

    const interval = 3000 / speed;
    timerRef.current = setTimeout(advanceOne, interval);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [isPlaying, speed, advanceOne]);

  const goToSlide = (idx: number) => {
    setCurrentSlide(idx);
    setVisibleBullets(0);
    setIsPlaying(false);
  };

  const prevSlide = () => {
    if (visibleBullets > 0) {
      setVisibleBullets(0);
    } else if (currentSlide > 0) {
      setCurrentSlide((s) => s - 1);
      setVisibleBullets(slides[currentSlide - 1]?.bullets?.length ?? 0);
    }
  };

  const nextSlide = () => {
    if (!allBulletsVisible) {
      setVisibleBullets(totalBullets);
    } else if (currentSlide < slides.length - 1) {
      setCurrentSlide((s) => s + 1);
      setVisibleBullets(0);
    }
  };

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = (e.clientX - rect.left) / rect.width;
    const targetStep = Math.round(pct * totalSteps);

    let accumulated = 0;
    for (let i = 0; i < slides.length; i++) {
      const slideBullets = (slides[i].bullets?.length ?? 0) + 1;
      if (accumulated + slideBullets > targetStep) {
        setCurrentSlide(i);
        setVisibleBullets(Math.max(0, targetStep - accumulated));
        break;
      }
      accumulated += slideBullets;
    }
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      switch (e.key) {
        case " ":
          e.preventDefault();
          setIsPlaying((p) => !p);
          break;
        case "ArrowRight":
          nextSlide();
          break;
        case "ArrowLeft":
          prevSlide();
          break;
        case "f":
          toggleFullscreen();
          break;
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentSlide, visibleBullets, totalBullets, slides.length]);

  useEffect(() => {
    const handleFsChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", handleFsChange);
    return () => document.removeEventListener("fullscreenchange", handleFsChange);
  }, []);

  if (!slides.length) {
    return (
      <div className="surface-card rounded-2xl p-12 text-center text-slate-400">
        No slides available for this class yet.
      </div>
    );
  }

  const layoutClasses = {
    title: "items-center justify-center text-center",
    bullets: "items-start justify-center",
    bullets_image: "items-start justify-center",
    summary: "items-center justify-center text-center",
  };

  return (
    <div ref={containerRef} className={`flex flex-col surface-card rounded-2xl overflow-hidden ${isFullscreen ? "fixed inset-0 z-50 rounded-none" : ""}`}>
      {/* Slide area */}
      <div
        className={`relative flex flex-col ${layoutClasses[slide?.layout ?? "bullets"]} min-h-[420px] p-8 md:p-12 flex-1`}
        style={{
          background: "linear-gradient(135deg, #13213d 0%, #20355f 45%, #12274a 100%)",
        }}
      >
        {/* Slide number badge */}
        <div className="absolute top-4 right-4 text-xs text-sky-200/70 font-mono">
          {currentSlide + 1} / {slides.length}
        </div>

        {/* Course title watermark for title slides */}
        {slide?.layout === "title" && (
          <p className="text-sky-200/50 text-sm font-mono mb-4 tracking-wider uppercase">
            {classTitle}
          </p>
        )}

        <h2 className={`font-bold text-white mb-6 leading-tight ${slide?.layout === "title" ? "text-3xl md:text-4xl" : "text-xl md:text-2xl"}`}>
          {slide?.title}
        </h2>

        {slide?.bullets && slide.bullets.length > 0 && (
          <ul className={`space-y-3 ${slide?.layout === "title" || slide?.layout === "summary" ? "max-w-lg" : "max-w-2xl w-full"}`}>
            {slide.bullets.map((bullet, i) => (
              <li
                key={`${currentSlide}-${i}`}
                className={`flex items-start gap-3 transition-all duration-500 ${
                  i < visibleBullets
                    ? "opacity-100 translate-y-0"
                    : "opacity-0 translate-y-2 pointer-events-none"
                }`}
              >
                <span className="mt-1.5 w-2 h-2 rounded-full bg-sky-300 flex-shrink-0" />
                <span className="text-slate-100 leading-relaxed">{bullet}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Controls bar */}
      <div className="bg-slate-950/70 border-t border-slate-700 px-4 py-3">
        {/* Progress bar */}
        <div
          className="w-full h-1.5 bg-slate-700 rounded-full mb-3 cursor-pointer group"
          onClick={handleProgressClick}
        >
          <div
            className="h-full bg-sky-400 rounded-full transition-all duration-300 relative"
            style={{ width: `${progress}%` }}
          >
            <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 bg-sky-300 rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Play/Pause */}
          <button
            onClick={() => setIsPlaying((p) => !p)}
            className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-slate-800 transition-colors text-slate-200 hover:text-white"
          >
            {isPlaying ? (
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" />
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z" />
              </svg>
            )}
          </button>

          {/* Prev/Next */}
          <button
            onClick={prevSlide}
            disabled={currentSlide === 0 && visibleBullets === 0}
            className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-slate-800 transition-colors text-slate-200 hover:text-white disabled:text-slate-600"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <button
            onClick={nextSlide}
            disabled={currentSlide === slides.length - 1 && allBulletsVisible}
            className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-slate-800 transition-colors text-slate-200 hover:text-white disabled:text-slate-600"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>

          {/* Slide indicator */}
          <span className="text-slate-300 text-sm font-mono">
            Slide {currentSlide + 1}/{slides.length}
          </span>

          <div className="flex-1" />

          {/* Speed */}
          <div className="flex items-center gap-1">
            {[0.5, 1, 1.5, 2].map((s) => (
              <button
                key={s}
                onClick={() => setSpeed(s)}
                className={`px-2 py-1 text-xs rounded transition-colors ${
                  speed === s
                    ? "bg-sky-500 text-slate-950"
                    : "text-slate-300 hover:text-white hover:bg-slate-800"
                }`}
              >
                {s}x
              </button>
            ))}
          </div>

          {/* Speaker notes toggle */}
          <button
            onClick={() => setShowNotes((n) => !n)}
            className={`w-9 h-9 flex items-center justify-center rounded-lg transition-colors ${
              showNotes ? "bg-sky-500/20 text-sky-200" : "text-slate-300 hover:text-white hover:bg-slate-800"
            }`}
            title="Toggle speaker notes"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </button>

          {/* Fullscreen */}
          <button
            onClick={toggleFullscreen}
            className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-slate-800 transition-colors text-slate-300 hover:text-white"
            title="Toggle fullscreen"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {isFullscreen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 9L4 4m0 0v5m0-5h5m6 6l5 5m0 0v-5m0 5h-5" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5v-4m0 4h-4m4 0l-5-5" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Speaker notes panel */}
      {showNotes && slide?.speakerNotes && (
        <div className="bg-slate-950/70 border-t border-slate-700 px-6 py-4 max-h-40 overflow-y-auto">
          <p className="text-xs text-slate-400 uppercase tracking-wider mb-2 font-medium">Speaker Notes</p>
          <p className="text-slate-100 text-sm leading-relaxed">{slide.speakerNotes}</p>
        </div>
      )}

      {/* Slide thumbnails */}
      <div className="bg-slate-950/70 border-t border-slate-700 px-4 py-2 flex gap-2 overflow-x-auto">
        {slides.map((s, i) => (
          <button
            key={i}
            onClick={() => goToSlide(i)}
            className={`flex-shrink-0 w-20 h-12 rounded-lg text-xs flex items-center justify-center transition-all ${
              i === currentSlide
                ? "bg-sky-500/20 border-2 border-sky-400 text-sky-200"
                : "bg-slate-800 border border-slate-700 text-slate-300 hover:border-slate-500 hover:text-white"
            }`}
          >
            <span className="truncate px-1">{i + 1}. {s.title}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
