"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { CourseClass, Slide, KeyConcept } from "@/lib/types";
import { useToast } from "@/components/ui/Toast";

interface Props {
  classItem: CourseClass;
  index: number;
}

export default function ClassEditor({ classItem, index }: Props) {
  const router = useRouter();
  const { pushToast } = useToast();
  const [isExpanded, setIsExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState<
    "summary" | "slides" | "script" | "objectives" | "exercises"
  >("summary");

  const [summary, setSummary] = useState(classItem.summary);
  const [script, setScript] = useState(classItem.script ?? "");
  const [exercisesText, setExercisesText] = useState((classItem.exercises ?? []).join("\n"));
  const [objectivesText, setObjectivesText] = useState(
    (classItem.learning_objectives ?? []).join("\n"),
  );
  const [slides, setSlides] = useState<Slide[]>(classItem.slides ?? []);
  const [keyConcepts, setKeyConcepts] = useState<KeyConcept[]>(classItem.key_concepts ?? []);

  const [saving, setSaving] = useState(false);
  const [regenerating, setRegenerating] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/class-update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          classId: classItem.id,
          summary,
          script,
          exercises: exercisesText.split("\n").map((s) => s.trim()).filter(Boolean),
          learning_objectives: objectivesText.split("\n").map((s) => s.trim()).filter(Boolean),
          slides,
          key_concepts: keyConcepts,
        }),
      });
      if (!res.ok) throw new Error("Save failed");
      pushToast(`Class ${index + 1} saved`, "success");
      router.refresh();
    } catch {
      pushToast("Failed to save class", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleRegenerate = async () => {
    if (!confirm("This will regenerate all content for this class. Continue?")) return;
    setRegenerating(true);
    try {
      const res = await fetch("/api/class-regenerate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ classId: classItem.id }),
      });
      if (!res.ok) throw new Error("Regeneration failed");
      const data = await res.json();
      const c = data.class;
      setSummary(c.summary);
      setScript(c.script ?? "");
      setExercisesText((c.exercises ?? []).join("\n"));
      setObjectivesText((c.learning_objectives ?? []).join("\n"));
      setSlides(c.slides ?? []);
      setKeyConcepts(c.key_concepts ?? []);
      pushToast(`Class ${index + 1} regenerated`, "success");
      router.refresh();
    } catch {
      pushToast("Regeneration failed", "error");
    } finally {
      setRegenerating(false);
    }
  };

  const updateSlide = (idx: number, field: keyof Slide, value: unknown) => {
    setSlides((prev) => prev.map((s, i) => (i === idx ? { ...s, [field]: value } : s)));
  };
  const removeSlide = (idx: number) => setSlides((prev) => prev.filter((_, i) => i !== idx));
  const addSlide = () => {
    setSlides((prev) => [
      ...prev,
      {
        position: prev.length,
        title: "New slide",
        bullets: ["Point 1"],
        speakerNotes: "",
        layout: "bullets",
      },
    ]);
  };

  const updateConcept = (idx: number, field: keyof KeyConcept, value: string) => {
    setKeyConcepts((prev) => prev.map((c, i) => (i === idx ? { ...c, [field]: value } : c)));
  };
  const addConcept = () => setKeyConcepts((prev) => [...prev, { term: "", definition: "" }]);
  const removeConcept = (idx: number) => setKeyConcepts((prev) => prev.filter((_, i) => i !== idx));

  const tabs = [
    { id: "summary" as const, label: "Summary" },
    { id: "slides" as const, label: `Slides (${slides.length})` },
    { id: "script" as const, label: "Script" },
    { id: "objectives" as const, label: "Objectives" },
    { id: "exercises" as const, label: "Exercises" },
  ];

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
      <button
        onClick={() => setIsExpanded((v) => !v)}
        className="w-full flex items-center gap-4 px-5 py-4 hover:bg-gray-800/50 transition-colors text-left"
      >
        <span className="text-indigo-500 font-mono text-sm w-6 text-right flex-shrink-0">
          {index + 1}
        </span>
        <span className="font-semibold text-white flex-1 truncate">{classItem.title}</span>
        <svg
          className={`w-4 h-4 text-gray-500 transition-transform ${isExpanded ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isExpanded && (
        <div className="border-t border-gray-800">
          <div className="flex border-b border-gray-800 overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2.5 text-sm whitespace-nowrap transition-colors ${
                  activeTab === tab.id
                    ? "text-indigo-400 border-b-2 border-indigo-500"
                    : "text-gray-500 hover:text-gray-300"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="p-5 space-y-4">
            {activeTab === "summary" && (
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Class summary</label>
                <textarea
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  rows={4}
                  className="w-full bg-gray-950 border border-gray-700 rounded-lg px-4 py-3 text-gray-200 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <div className="mt-4">
                  <label className="block text-sm font-medium text-gray-400 mb-2">Key concepts</label>
                  <div className="space-y-2">
                    {keyConcepts.map((c, i) => (
                      <div key={i} className="flex gap-2">
                        <input
                          value={c.term}
                          onChange={(e) => updateConcept(i, "term", e.target.value)}
                          className="w-1/3 bg-gray-950 border border-gray-700 rounded-lg px-3 py-2 text-indigo-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          placeholder="Term"
                        />
                        <input
                          value={c.definition}
                          onChange={(e) => updateConcept(i, "definition", e.target.value)}
                          className="flex-1 bg-gray-950 border border-gray-700 rounded-lg px-3 py-2 text-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          placeholder="Definition"
                        />
                        <button
                          onClick={() => removeConcept(i)}
                          className="px-2 text-red-400 border border-red-900 rounded text-xs"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                  <button onClick={addConcept} className="mt-2 text-xs text-indigo-400 hover:text-indigo-300">
                    + Add concept
                  </button>
                </div>
              </div>
            )}

            {activeTab === "slides" && (
              <div className="space-y-4">
                {slides.map((slide, i) => (
                  <div key={i} className="bg-gray-950 border border-gray-700 rounded-lg p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-gray-500 font-mono">Slide {i + 1}</span>
                        <span className="text-xs text-gray-600 bg-gray-800 px-2 py-0.5 rounded">
                          {slide.layout}
                        </span>
                      </div>
                      <button
                        onClick={() => removeSlide(i)}
                        className="px-2 py-1 text-xs border border-red-900 rounded text-red-400"
                      >
                        Remove
                      </button>
                    </div>
                    <input
                      value={slide.title}
                      onChange={(e) => updateSlide(i, "title", e.target.value)}
                      className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    <textarea
                      value={(slide.bullets ?? []).join("\n")}
                      onChange={(e) => updateSlide(i, "bullets", e.target.value.split("\n"))}
                      rows={3}
                      className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    <textarea
                      value={slide.speakerNotes}
                      onChange={(e) => updateSlide(i, "speakerNotes", e.target.value)}
                      rows={2}
                      className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                ))}
                <button onClick={addSlide} className="text-sm text-indigo-400 hover:text-indigo-300">
                  + Add slide
                </button>
              </div>
            )}

            {activeTab === "script" && (
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Voiceover script</label>
                <textarea
                  value={script}
                  onChange={(e) => setScript(e.target.value)}
                  rows={12}
                  className="w-full bg-gray-950 border border-gray-700 rounded-lg px-4 py-3 text-gray-200 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            )}

            {activeTab === "objectives" && (
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">
                  Learning objectives (one per line)
                </label>
                <textarea
                  value={objectivesText}
                  onChange={(e) => setObjectivesText(e.target.value)}
                  rows={6}
                  className="w-full bg-gray-950 border border-gray-700 rounded-lg px-4 py-3 text-gray-200 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            )}

            {activeTab === "exercises" && (
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">
                  Exercises (one per line)
                </label>
                <textarea
                  value={exercisesText}
                  onChange={(e) => setExercisesText(e.target.value)}
                  rows={6}
                  className="w-full bg-gray-950 border border-gray-700 rounded-lg px-4 py-3 text-gray-200 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            )}

            <div className="flex items-center gap-3 pt-2 border-t border-gray-800">
              <button
                onClick={handleSave}
                disabled={saving || regenerating}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-gray-800 disabled:text-gray-600 text-white font-medium rounded-lg text-sm"
              >
                {saving ? "Saving..." : "Save changes"}
              </button>
              <button
                onClick={handleRegenerate}
                disabled={saving || regenerating}
                className="px-5 py-2 border border-amber-800 hover:border-amber-600 text-amber-400 rounded-lg text-sm"
              >
                {regenerating ? "Regenerating..." : "Regenerate with AI"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
