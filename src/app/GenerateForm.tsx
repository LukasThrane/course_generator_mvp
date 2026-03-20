"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function GenerateForm() {
  const router = useRouter();
  const [subjectCode, setSubjectCode] = useState("GEOG101");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subjectCode }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error ?? "Generation failed");
      }

      router.push(`/course/${data.courseId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col sm:flex-row gap-3 max-w-xl"
    >
      <input
        type="text"
        value={subjectCode}
        onChange={(e) => setSubjectCode(e.target.value.toUpperCase())}
        placeholder="e.g. GEOG101"
        className="flex-1 bg-gray-900 border border-gray-700 text-white placeholder-gray-500 rounded-xl px-5 py-3.5 text-lg font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
        disabled={loading}
        required
      />
      <button
        type="submit"
        disabled={loading || !subjectCode.trim()}
        className="px-8 py-3.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-900 disabled:text-indigo-400 text-white font-semibold rounded-xl transition-colors text-lg flex items-center gap-2 whitespace-nowrap"
      >
        {loading ? (
          <>
            <SpinnerIcon />
            Generating…
          </>
        ) : (
          "Generate course"
        )}
      </button>

      {error && (
        <p className="sm:col-span-2 text-red-400 text-sm mt-1">{error}</p>
      )}
    </form>
  );
}

function SpinnerIcon() {
  return (
    <svg
      className="w-5 h-5 animate-spin"
      fill="none"
      viewBox="0 0 24 24"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
      />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8v8H4z"
      />
    </svg>
  );
}
