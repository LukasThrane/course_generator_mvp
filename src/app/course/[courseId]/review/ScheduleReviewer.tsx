"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { CourseClass } from "@/lib/types";
import { useToast } from "@/components/ui/Toast";

interface Props {
  courseId: string;
  classes: CourseClass[];
}

export default function ScheduleReviewer({ courseId, classes }: Props) {
  const router = useRouter();
  const { pushToast } = useToast();
  const [items, setItems] = useState(
    classes.map((c) => ({ id: c.id, title: c.title, summary: c.summary, removed: false })),
  );
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateItem = (index: number, field: "title" | "summary", value: string) => {
    setItems((prev) => prev.map((item, i) => (i === index ? { ...item, [field]: value } : item)));
  };

  const moveItem = (index: number, dir: -1 | 1) => {
    setItems((prev) => {
      const target = index + dir;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/schedule-update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId, classes: items }),
      });
      if (!res.ok) throw new Error("Failed to save");
      pushToast("Schedule saved", "success");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const handleGenerate = async () => {
    setGenerating(true);
    setError(null);
    try {
      await handleSave();
      const res = await fetch("/api/generate-classes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId }),
      });
      if (!res.ok) throw new Error("Failed to start generation");
      pushToast("Started full content generation", "success");
      router.push(`/course/${courseId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Generation failed");
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-4">
      {items.map((item, i) => (
        <div key={item.id} className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <div className="flex items-start gap-4">
            <span className="text-indigo-500 font-mono text-sm w-6 pt-1 flex-shrink-0 text-right">
              {i + 1}
            </span>
            <div className="flex-1 space-y-3">
              <input
                value={item.title}
                onChange={(e) => updateItem(i, "title", e.target.value)}
                disabled={item.removed}
                className="w-full bg-gray-950 border border-gray-700 rounded-lg px-3 py-2 text-white font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
              <textarea
                value={item.summary}
                onChange={(e) => updateItem(i, "summary", e.target.value)}
                rows={2}
                disabled={item.removed}
                className="w-full bg-gray-950 border border-gray-700 rounded-lg px-3 py-2 text-gray-300 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-y"
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => moveItem(i, -1)}
                  className="px-2 py-1 text-xs border border-gray-700 rounded hover:border-gray-500 text-gray-400"
                >
                  Move up
                </button>
                <button
                  type="button"
                  onClick={() => moveItem(i, 1)}
                  className="px-2 py-1 text-xs border border-gray-700 rounded hover:border-gray-500 text-gray-400"
                >
                  Move down
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setItems((prev) =>
                      prev.map((it, idx) => (idx === i ? { ...it, removed: !it.removed } : it)),
                    )
                  }
                  className={`px-2 py-1 text-xs border rounded ${
                    item.removed
                      ? "border-emerald-700 text-emerald-400"
                      : "border-red-800 text-red-400"
                  }`}
                >
                  {item.removed ? "Restore" : "Remove"}
                </button>
              </div>
            </div>
          </div>
        </div>
      ))}

      {error && <p className="text-red-400 text-sm">{error}</p>}

      <div className="flex items-center gap-4 pt-4">
        <button
          onClick={handleSave}
          disabled={saving || generating}
          className="px-6 py-2.5 border border-gray-700 hover:border-indigo-500 text-gray-300 hover:text-white rounded-xl transition-colors disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save changes"}
        </button>
        <button
          onClick={handleGenerate}
          disabled={generating}
          className="px-8 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-gray-800 disabled:text-gray-600 text-white font-semibold rounded-xl transition-colors flex items-center gap-2"
        >
          {generating ? (
            <>
              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
              </svg>
              Starting generation...
            </>
          ) : (
            "Confirm & generate full content"
          )}
        </button>
      </div>
    </div>
  );
}
