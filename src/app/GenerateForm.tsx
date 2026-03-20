"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function GenerateForm() {
  const router = useRouter();
  const [courseCode, setCourseCode] = useState("");
  const [desiredContent, setDesiredContent] = useState("");
  const [level, setLevel] = useState("university");
  const [numClasses, setNumClasses] = useState(10);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/generate-schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseCode, desiredContent, level, numClasses }),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || "Generation failed");
      }

      const data = await res.json();
      router.push(`/course/${data.courseId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-3xl surface-card rounded-2xl p-6 md:p-8">
      <div className="flex items-center gap-2 text-xs text-slate-400">
        <span className="teacher-chip rounded-full px-2 py-0.5">Step 1</span>
        Course planning input
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">Course code</label>
          <input
            type="text"
            value={courseCode}
            onChange={(e) => setCourseCode(e.target.value.toUpperCase())}
            placeholder="e.g. GEOG101"
            className="w-full bg-slate-950/70 border border-slate-700 text-white placeholder-slate-500 rounded-xl px-4 py-3 font-mono focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent"
            disabled={loading}
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">Academic level</label>
          <select
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            disabled={loading}
            className="w-full bg-slate-950/70 border border-slate-700 text-white rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent"
            required
          >
            <option value="elementary">Elementary</option>
            <option value="high_school">High School</option>
            <option value="university">University</option>
            <option value="professional">Professional</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-300 mb-2">
          Course description
        </label>
        <textarea
          value={desiredContent}
          onChange={(e) => setDesiredContent(e.target.value)}
          placeholder="Describe what the course should cover: topics, learning goals, specific areas of focus..."
          rows={4}
          disabled={loading}
          required
          className="w-full bg-slate-950/70 border border-slate-700 text-white placeholder-slate-500 rounded-xl px-4 py-3 leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent resize-y"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-300 mb-2">
          Number of classes: <span className="text-indigo-300 font-semibold">{numClasses}</span>
        </label>
        <div className="flex items-center gap-4">
          <span className="text-slate-500 text-sm">8</span>
          <input
            type="range"
            min={8}
            max={12}
            value={numClasses}
            onChange={(e) => setNumClasses(Number(e.target.value))}
            disabled={loading}
            className="flex-1 accent-indigo-500 h-2"
          />
          <span className="text-slate-500 text-sm">12</span>
        </div>
        <p className="text-slate-400 text-xs mt-1">
          Estimated generation time: ~{numClasses * 8}-{numClasses * 12} seconds
        </p>
      </div>

      <div className="flex items-center gap-4 pt-2">
        <button
          type="submit"
          disabled={loading || !courseCode.trim() || !desiredContent.trim()}
          className="px-8 py-3 bg-indigo-500 hover:bg-indigo-400 disabled:bg-slate-700 disabled:text-slate-500 text-white font-semibold rounded-xl transition-colors flex items-center gap-2 shadow-lg shadow-indigo-900/30"
        >
          {loading ? (
            <>
              <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
              </svg>
              Generating schedule...
            </>
          ) : (
            "Generate course schedule"
          )}
        </button>
        {error && <p className="text-red-300 text-sm">{error}</p>}
      </div>
    </form>
  );
}
