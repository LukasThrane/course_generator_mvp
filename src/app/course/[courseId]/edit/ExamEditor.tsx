"use client";

import { useState } from "react";
import type { ExamQuestion } from "@/lib/types";
import { useToast } from "@/components/ui/Toast";

interface Props {
  examId: string;
  initialQuestions: ExamQuestion[];
}

export default function ExamEditor({ examId, initialQuestions }: Props) {
  const { pushToast } = useToast();
  const [questions, setQuestions] = useState<ExamQuestion[]>(initialQuestions);
  const [saving, setSaving] = useState(false);

  const updateQuestion = (index: number, patch: Partial<ExamQuestion>) => {
    setQuestions((prev) => prev.map((q, i) => (i === index ? { ...q, ...patch } : q)));
  };

  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/exam-update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ examId, questions }),
      });
      if (!res.ok) throw new Error("Failed");
      pushToast("Exam updated", "success");
    } catch {
      pushToast("Failed to save exam", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="mt-10">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold text-gray-200">Exam editor</h2>
        <button
          onClick={save}
          disabled={saving}
          className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:bg-gray-800 text-sm"
        >
          {saving ? "Saving..." : "Save exam"}
        </button>
      </div>
      <div className="space-y-4">
        {questions.map((q, idx) => (
          <div key={idx} className="bg-gray-900 border border-gray-800 rounded-xl p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs">
              <span className="text-indigo-400 font-mono">Q{idx + 1}</span>
              <span className="text-gray-500">{q.type}</span>
              <span className="text-gray-600">Class {q.classPosition + 1}</span>
            </div>
            <textarea
              value={q.question}
              onChange={(e) => updateQuestion(idx, { question: e.target.value })}
              rows={2}
              className="w-full bg-gray-950 border border-gray-700 rounded-lg px-3 py-2 text-sm"
            />
            {q.type === "multiple_choice" && (
              <textarea
                value={(q.options ?? []).join("\n")}
                onChange={(e) =>
                  updateQuestion(idx, {
                    options: e.target.value.split("\n").map((v) => v.trim()).filter(Boolean),
                  })
                }
                rows={4}
                className="w-full bg-gray-950 border border-gray-700 rounded-lg px-3 py-2 text-sm"
              />
            )}
            <input
              value={q.correctAnswer}
              onChange={(e) => updateQuestion(idx, { correctAnswer: e.target.value })}
              className="w-full bg-gray-950 border border-gray-700 rounded-lg px-3 py-2 text-sm"
              placeholder="Correct answer"
            />
            <textarea
              value={q.explanation}
              onChange={(e) => updateQuestion(idx, { explanation: e.target.value })}
              rows={2}
              className="w-full bg-gray-950 border border-gray-700 rounded-lg px-3 py-2 text-sm"
              placeholder="Explanation"
            />
          </div>
        ))}
      </div>
    </section>
  );
}
