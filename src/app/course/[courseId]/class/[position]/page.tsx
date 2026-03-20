import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import type { CourseClass, Slide, KeyConcept } from "@/lib/types";
import PresentationViewer from "@/components/player/PresentationViewer";

interface Props {
  params: Promise<{ courseId: string; position: string }>;
}

export const dynamic = "force-dynamic";

export default async function ClassPage({ params }: Props) {
  const { courseId, position } = await params;
  const pos = parseInt(position, 10);

  const course = await prisma.course.findUnique({
    where: { id: courseId },
    select: { id: true, title: true, course_code: true, classes: { orderBy: { position: "asc" } } },
  });

  if (!course) notFound();

  const cls = course.classes.find((c) => c.position === pos);
  if (!cls) notFound();

  const classData = cls as unknown as CourseClass;
  const slides = (classData.slides ?? []) as Slide[];
  const objectives = (classData.learning_objectives ?? []) as string[];
  const concepts = (classData.key_concepts ?? []) as KeyConcept[];
  const exercises = (classData.exercises ?? []) as string[];
  const totalClasses = course.classes.length;

  return (
    <main className="min-h-screen text-white">
      <header className="border-b border-slate-800/80 px-6 lg:px-8 py-4 flex items-center gap-4">
        <Link href={`/course/${courseId}`} className="text-gray-400 hover:text-white transition-colors">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </Link>
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-sm font-mono text-sky-300">{course.course_code}</span>
          <span className="text-slate-600">/</span>
          <span className="text-white font-semibold truncate">{classData.title}</span>
        </div>
        <span className="text-xs text-slate-300 bg-slate-800 px-2 py-0.5 rounded-full flex-shrink-0">
          Class {pos + 1} of {totalClasses}
        </span>
      </header>

      <div className="max-w-6xl mx-auto px-6 lg:px-8 py-8">
        {/* Presentation viewer */}
        <PresentationViewer slides={slides} classTitle={classData.title} />

        {/* Content panels below */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-8">
          {/* Learning objectives */}
          {objectives.length > 0 && (
            <div className="surface-card rounded-xl p-5">
              <h3 className="text-sm font-semibold text-slate-200 uppercase tracking-wider mb-3 flex items-center gap-2">
                <svg className="w-4 h-4 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Learning Objectives
              </h3>
              <ul className="space-y-2">
                {objectives.map((obj, i) => (
                  <li key={i} className="text-slate-200/90 text-sm leading-relaxed flex items-start gap-2">
                    <span className="text-emerald-500 mt-0.5 flex-shrink-0">-</span>
                    {obj}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Key concepts */}
          {concepts.length > 0 && (
            <div className="surface-card rounded-xl p-5">
              <h3 className="text-sm font-semibold text-slate-200 uppercase tracking-wider mb-3 flex items-center gap-2">
                <svg className="w-4 h-4 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
                Key Concepts
              </h3>
              <div className="space-y-3">
                {concepts.map((c, i) => (
                  <div key={i}>
                    <p className="text-indigo-200 text-sm font-medium">{c.term}</p>
                    <p className="text-slate-300/85 text-xs mt-0.5 leading-relaxed">{c.definition}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Exercises */}
          {exercises.length > 0 && (
            <div className="surface-card rounded-xl p-5">
              <h3 className="text-sm font-semibold text-slate-200 uppercase tracking-wider mb-3 flex items-center gap-2">
                <svg className="w-4 h-4 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                </svg>
                Exercises
              </h3>
              <ul className="space-y-2">
                {exercises.map((ex, i) => (
                  <li key={i} className="text-slate-200/90 text-sm leading-relaxed flex items-start gap-2">
                    <span className="text-amber-500 font-mono text-xs mt-0.5 flex-shrink-0">{i + 1}.</span>
                    {ex}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Script section */}
        {classData.script && (
          <div className="mt-8 surface-card rounded-xl p-6">
            <h3 className="text-sm font-semibold text-slate-200 uppercase tracking-wider mb-4 flex items-center gap-2">
              <svg className="w-4 h-4 text-violet-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
              </svg>
              Voiceover Script
            </h3>
            <div className="text-slate-200/90 text-sm leading-relaxed whitespace-pre-wrap max-h-96 overflow-y-auto">
              {classData.script}
            </div>
          </div>
        )}

        {/* Prev/Next nav */}
        <div className="flex items-center justify-between mt-8 pt-6 border-t border-slate-800">
          {pos > 0 ? (
            <Link
              href={`/course/${courseId}/class/${pos - 1}`}
              className="flex items-center gap-2 text-slate-300 hover:text-white transition-colors text-sm"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Previous class
            </Link>
          ) : (
            <div />
          )}
          {pos < totalClasses - 1 ? (
            <Link
              href={`/course/${courseId}/class/${pos + 1}`}
              className="flex items-center gap-2 text-slate-300 hover:text-white transition-colors text-sm"
            >
              Next class
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          ) : (
            <div />
          )}
        </div>
      </div>
    </main>
  );
}
