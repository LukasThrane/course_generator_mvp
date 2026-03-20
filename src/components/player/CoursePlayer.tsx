"use client";

import { useRef, useState, useEffect, useCallback } from "react";
import { Slide, Cue } from "@/lib/types";
import ProgressBar from "./ProgressBar";
import SlideRenderer from "./SlideRenderer";

interface CoursePlayerProps {
  slides: Slide[];
  courseTitle?: string;
}

export default function CoursePlayer({ slides }: CoursePlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);

  const currentSlide = slides[currentSlideIndex];

  // Total elapsed seconds across all previous slides
  const totalDuration = slides.reduce(
    (sum, s) => sum + (s.duration_seconds ?? 0),
    0
  );
  const elapsedBeforeCurrentSlide = slides
    .slice(0, currentSlideIndex)
    .reduce((sum, s) => sum + (s.duration_seconds ?? 0), 0);
  const globalCurrentTime = elapsedBeforeCurrentSlide + currentTime;

  // Cues that have fired so far in the current slide
  const activeCues: Cue[] = currentSlide?.cues.filter(
    (c) => c.ts <= currentTime
  ) ?? [];

  const handleTimeUpdate = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    setCurrentTime(audio.currentTime);
  }, []);

  const handleSlideEnded = useCallback(() => {
    if (currentSlideIndex < slides.length - 1) {
      setCurrentSlideIndex((i) => i + 1);
      setCurrentTime(0);
    } else {
      setIsPlaying(false);
    }
  }, [currentSlideIndex, slides.length]);

  // Load new slide audio when slide changes
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentSlide?.audio_url) return;
    audio.src = currentSlide.audio_url;
    audio.load();
    if (isPlaying) {
      audio.play().catch(() => setIsPlaying(false));
    }
    setCurrentTime(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentSlideIndex]);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio.play().catch(() => setIsPlaying(false));
      setIsPlaying(true);
    }
  };

  const handleVolumeChange = (v: number) => {
    setVolume(v);
    if (audioRef.current) audioRef.current.volume = v;
    setIsMuted(v === 0);
  };

  const toggleMute = () => {
    const audio = audioRef.current;
    if (!audio) return;
    const newMuted = !isMuted;
    setIsMuted(newMuted);
    audio.volume = newMuted ? 0 : volume;
  };

  // Seek by global time across all slides
  const handleSeek = (globalTs: number) => {
    let remaining = globalTs;
    for (let i = 0; i < slides.length; i++) {
      const dur = slides[i].duration_seconds ?? 0;
      if (remaining <= dur || i === slides.length - 1) {
        setCurrentSlideIndex(i);
        setCurrentTime(remaining);
        if (audioRef.current) {
          audioRef.current.currentTime = remaining;
        }
        break;
      }
      remaining -= dur;
    }
  };

  const goToSlide = (index: number) => {
    setCurrentSlideIndex(index);
    setCurrentTime(0);
    if (audioRef.current) audioRef.current.currentTime = 0;
  };

  return (
    <div className="bg-gray-950 rounded-2xl overflow-hidden shadow-2xl w-full max-w-4xl mx-auto">
      {/* Slide display */}
      <SlideRenderer slide={currentSlide} activeCues={activeCues} />

      {/* Player controls */}
      <div className="bg-gray-900 px-6 py-4 space-y-3">
        {/* Progress bar */}
        <ProgressBar
          currentTime={globalCurrentTime}
          duration={totalDuration}
          slides={slides}
          onSeek={handleSeek}
        />

        <div className="flex items-center gap-4">
          {/* Play/Pause */}
          <button
            onClick={togglePlay}
            className="w-10 h-10 rounded-full bg-indigo-600 hover:bg-indigo-500 flex items-center justify-center transition-colors flex-shrink-0"
            aria-label={isPlaying ? "Pause" : "Play"}
          >
            {isPlaying ? (
              <PauseIcon />
            ) : (
              <PlayIcon />
            )}
          </button>

          {/* Time display */}
          <span className="text-gray-400 text-sm font-mono tabular-nums select-none">
            {formatTime(globalCurrentTime)} / {formatTime(totalDuration)}
          </span>

          {/* Slide title */}
          <span className="text-white text-sm font-medium truncate flex-1 text-center">
            {currentSlide?.title}
          </span>

          {/* Volume */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              onClick={toggleMute}
              className="text-gray-400 hover:text-white transition-colors"
              aria-label={isMuted ? "Unmute" : "Mute"}
            >
              {isMuted || volume === 0 ? <MuteIcon /> : <VolumeIcon />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={isMuted ? 0 : volume}
              onChange={(e) => handleVolumeChange(Number(e.target.value))}
              className="w-20 accent-indigo-500 cursor-pointer"
              aria-label="Volume"
            />
          </div>
        </div>

        {/* Slide navigation pills */}
        <div className="flex gap-2 pt-1">
          {slides.map((slide, i) => (
            <button
              key={slide.id}
              onClick={() => goToSlide(i)}
              className={`flex-1 h-1.5 rounded-full transition-colors ${
                i === currentSlideIndex
                  ? "bg-indigo-500"
                  : i < currentSlideIndex
                  ? "bg-indigo-800"
                  : "bg-gray-700"
              }`}
              title={slide.title}
            />
          ))}
        </div>
      </div>

      {/* Hidden audio element */}
      <audio
        ref={audioRef}
        onTimeUpdate={handleTimeUpdate}
        onEnded={handleSlideEnded}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        preload="auto"
      />
    </div>
  );
}

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function PlayIcon() {
  return (
    <svg className="w-4 h-4 text-white ml-0.5" fill="currentColor" viewBox="0 0 24 24">
      <path d="M8 5v14l11-7z" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24">
      <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
    </svg>
  );
}

function VolumeIcon() {
  return (
    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
      <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02z" />
    </svg>
  );
}

function MuteIcon() {
  return (
    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
      <path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z" />
    </svg>
  );
}
