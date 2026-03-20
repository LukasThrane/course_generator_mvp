"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Slide } from "@/lib/types";

interface SlideEditorProps {
  slide: Slide;
  index: number;
}

export default function SlideEditor({ slide, index }: SlideEditorProps) {
  const router = useRouter();
  const [script, setScript] = useState(slide.script);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  const isDirty = script !== slide.script;

  const handleRegenerate = async () => {
    setLoading(true);
    setError(null);
    setSaved(false);

    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slideId: slide.id, script }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Regeneration failed");

      setSaved(true);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setIsExpanded((v) => !v)}
        className="w-full flex items-center gap-4 px-6 py-4 hover:bg-gray-800/50 transition-colors text-left"
      >
        <span className="text-indigo-500 font-mono text-sm w-5 flex-shrink-0">
          {index + 1}
        </span>
        <span className="font-semibold text-white flex-1">{slide.title}</span>
        {isDirty && (
          <span className="text-xs text-yellow-400 bg-yellow-400/10 px-2 py-0.5 rounded-full">
            unsaved
          </span>
        )}
        {saved && (
          <span className="text-xs text-emerald-400 bg-emerald-400/10 px-2 py-0.5 rounded-full">
            saved
          </span>
        )}
        <span className="text-gray-600 text-sm">
          {slide.duration_seconds ? `${Math.round(slide.duration_seconds)}s` : ""}
        </span>
        <svg
          className={`w-4 h-4 text-gray-500 transition-transform ${isExpanded ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Expanded editor */}
      {isExpanded && (
        <div className="border-t border-gray-800 px-6 py-5 space-y-5">
          {/* Script editor */}
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">
              Voiceover script
            </label>
            <textarea
              value={script}
              onChange={(e) => setScript(e.target.value)}
              rows={6}
              className="w-full bg-gray-950 border border-gray-700 rounded-lg px-4 py-3 text-gray-200 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-y"
              placeholder="Voiceover script…"
            />
            <p className="text-gray-600 text-xs mt-1">
              {script.trim().split(/\s+/).filter(Boolean).length} words
            </p>
          </div>

          {/* Cues preview */}
          <div>
            <p className="text-sm font-medium text-gray-400 mb-2">
              Cues ({slide.cues.length})
            </p>
            <div className="space-y-1">
              {slide.cues.map((cue, i) => (
                <div
                  key={i}
                  className="flex items-center gap-3 text-sm text-gray-500"
                >
                  <span
                    className={`text-xs px-1.5 py-0.5 rounded ${
                      cue.type === "bullet"
                        ? "bg-indigo-900/60 text-indigo-400"
                        : "bg-purple-900/60 text-purple-400"
                    }`}
                  >
                    {cue.type}
                  </span>
                  <span className="font-mono text-gray-600 w-10">
                    {cue.ts.toFixed(1)}s
                  </span>
                  <span className="truncate">{cue.content}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Audio preview */}
          {slide.audio_url && (
            <div>
              <p className="text-sm font-medium text-gray-400 mb-2">
                Current audio
              </p>
              <audio
                controls
                src={slide.audio_url}
                className="w-full h-10"
                style={{ colorScheme: "dark" }}
              />
            </div>
          )}

          {error && (
            <p className="text-red-400 text-sm">{error}</p>
          )}

          {/* Actions */}
          <div className="flex gap-3 pt-1">
            <button
              onClick={handleRegenerate}
              disabled={loading || !isDirty}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-gray-800 disabled:text-gray-600 text-white font-medium rounded-lg transition-colors flex items-center gap-2 text-sm"
            >
              {loading ? (
                <>
                  <SpinnerIcon />
                  Regenerating audio…
                </>
              ) : (
                <>
                  <MicIcon />
                  Regenerate audio
                </>
              )}
            </button>
            {isDirty && (
              <button
                onClick={() => setScript(slide.script)}
                className="px-5 py-2.5 border border-gray-700 hover:border-gray-500 text-gray-400 hover:text-white rounded-lg transition-colors text-sm"
              >
                Discard
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function SpinnerIcon() {
  return (
    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
    </svg>
  );
}

function MicIcon() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
    </svg>
  );
}
