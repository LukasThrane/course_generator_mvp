"use client";

import { useState } from "react";
import type { ExamQuestion } from "@/lib/types";

interface Props {
  questions: ExamQuestion[];
  classMap: Record<number, string>;
}

export default function ExamClient({ questions, classMap }: Props) {
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [revealed, setRevealed] = useState<Record<number, boolean>>({});
  const [showScore, setShowScore] = useState(false);

  const setAnswer = (idx: number, value: string) => {
    setAnswers((prev) => ({ ...prev, [idx]: value }));
  };

  const revealAnswer = (idx: number) => {
    setRevealed((prev) => ({ ...prev, [idx]: true }));
  };

  const correctCount = questions.filter(
    (q, i) => revealed[i] && answers[i]?.trim().toLowerCase() === q.correctAnswer?.trim().toLowerCase(),
  ).length;

  const revealedCount = Object.values(revealed).filter(Boolean).length;

  const groupedByClass: Record<number, { questions: (ExamQuestion & { idx: number })[] }> = {};
  questions.forEach((q, i) => {
    const pos = q.classPosition ?? 0;
    if (!groupedByClass[pos]) groupedByClass[pos] = { questions: [] };
    groupedByClass[pos].questions.push({ ...q, idx: i });
  });

  return (
    <div className="space-y-8">
      {Object.entries(groupedByClass)
        .sort(([a], [b]) => Number(a) - Number(b))
        .map(([pos, group]) => (
          <div key={pos}>
            <div className="flex items-center gap-3 mb-4">
              <span className="text-indigo-500 font-mono text-sm">{Number(pos) + 1}</span>
              <h3 className="text-sm font-medium text-gray-400">
                {classMap[Number(pos)] ?? `Class ${Number(pos) + 1}`}
              </h3>
            </div>

            <div className="space-y-4">
              {group.questions.map((q) => (
                <div key={q.idx} className="bg-gray-900 border border-gray-800 rounded-xl p-5">
                  <div className="flex items-start gap-3 mb-4">
                    <span className="text-xs text-gray-600 bg-gray-800 px-2 py-0.5 rounded-full flex-shrink-0 mt-0.5">
                      {q.type === "multiple_choice" ? "MC" : "Short Answer"}
                    </span>
                    <p className="text-gray-200 leading-relaxed">{q.question}</p>
                  </div>

                  {q.type === "multiple_choice" && q.options && (
                    <div className="space-y-2 ml-10 mb-4">
                      {q.options.map((opt, oi) => {
                        const isSelected = answers[q.idx] === opt;
                        const isRevealed = revealed[q.idx];
                        const isCorrect = opt === q.correctAnswer;

                        let optClass = "border-gray-700 hover:border-gray-600";
                        if (isRevealed && isCorrect) optClass = "border-emerald-500 bg-emerald-500/10";
                        else if (isRevealed && isSelected && !isCorrect) optClass = "border-red-500 bg-red-500/10";
                        else if (isSelected) optClass = "border-indigo-500 bg-indigo-500/10";

                        return (
                          <button
                            key={oi}
                            onClick={() => !isRevealed && setAnswer(q.idx, opt)}
                            disabled={isRevealed}
                            className={`w-full text-left px-4 py-2.5 rounded-lg border transition-colors text-sm ${optClass} ${
                              isRevealed ? "cursor-default" : "cursor-pointer"
                            }`}
                          >
                            <span className={isRevealed && isCorrect ? "text-emerald-300" : "text-gray-300"}>
                              {opt}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {q.type === "short_answer" && (
                    <div className="ml-10 mb-4">
                      <textarea
                        value={answers[q.idx] ?? ""}
                        onChange={(e) => setAnswer(q.idx, e.target.value)}
                        disabled={revealed[q.idx]}
                        rows={3}
                        placeholder="Type your answer..."
                        className="w-full bg-gray-950 border border-gray-700 rounded-lg px-4 py-2.5 text-gray-200 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-y disabled:opacity-50"
                      />
                    </div>
                  )}

                  <div className="ml-10 flex items-center gap-3">
                    {!revealed[q.idx] && (
                      <button
                        onClick={() => revealAnswer(q.idx)}
                        disabled={!answers[q.idx]}
                        className="text-sm px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-gray-800 disabled:text-gray-600 text-white rounded-lg transition-colors"
                      >
                        Check answer
                      </button>
                    )}
                    {revealed[q.idx] && (
                      <div className="text-sm space-y-2 w-full">
                        <div className="flex items-center gap-2">
                          {q.type === "multiple_choice" && answers[q.idx] === q.correctAnswer ? (
                            <span className="text-emerald-400 font-medium">Correct!</span>
                          ) : q.type === "multiple_choice" ? (
                            <span className="text-red-400 font-medium">Incorrect</span>
                          ) : (
                            <span className="text-indigo-400 font-medium">Model answer:</span>
                          )}
                        </div>
                        {q.type === "short_answer" && (
                          <p className="text-gray-400 bg-gray-950 rounded-lg px-3 py-2 text-sm">{q.correctAnswer}</p>
                        )}
                        <p className="text-gray-500 text-xs">{q.explanation}</p>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}

      {/* Score summary */}
      <div className="border-t border-gray-800 pt-6">
        {!showScore ? (
          <button
            onClick={() => setShowScore(true)}
            disabled={revealedCount === 0}
            className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-gray-800 disabled:text-gray-600 text-white font-medium rounded-xl transition-colors"
          >
            Show score summary
          </button>
        ) : (
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 text-center">
            <p className="text-3xl font-bold text-white mb-2">
              {correctCount} / {questions.length}
            </p>
            <p className="text-gray-400 text-sm">
              {revealedCount < questions.length
                ? `${questions.length - revealedCount} questions remaining`
                : "All questions answered"}
            </p>
            <div className="w-full bg-gray-800 rounded-full h-2 mt-4">
              <div
                className="bg-indigo-500 h-2 rounded-full transition-all"
                style={{ width: `${(correctCount / questions.length) * 100}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
