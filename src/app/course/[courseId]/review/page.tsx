import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import type { Course, CourseClass } from "@/lib/types";
import ScheduleReviewer from "./ScheduleReviewer";
import CourseStatusPoller from "../CourseStatusPoller";
import Link from "next/link";

interface Props {
  params: Promise<{ courseId: string }>;
}

async function getCourse(courseId: string): Promise<Course | null> {
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    include: { classes: { orderBy: { position: "asc" } } },
  });
  return course as unknown as Course | null;
}

export default async function ReviewPage({ params }: Props) {
  const { courseId } = await params;
  const course = await getCourse(courseId);

  if (!course) notFound();

  const classes = (course.classes ?? []) as CourseClass[];

  return (
    <main className="min-h-screen text-white">
      <header className="border-b border-slate-800/80 px-8 py-4 flex items-center gap-4">
        <Link href="/" className="text-gray-400 hover:text-white transition-colors">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </Link>
        <div className="flex items-center gap-3">
          <span className="text-sm font-mono text-sky-300">{course.course_code}</span>
          <span className="text-white font-semibold">{course.title ?? "Generating..."}</span>
        </div>
        <span className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/25 px-2 py-0.5 rounded-full">
          {course.status === "generating" ? "Generating..." : "Review schedule"}
        </span>
      </header>

      <div className="max-w-4xl mx-auto px-8 py-10">
        {course.status === "generating" && (
          <CourseStatusPoller courseId={courseId} targetStatus="schedule_review" redirectTo={`/course/${courseId}/review`} />
        )}

        {course.status === "schedule_review" && classes.length > 0 && (
          <>
            <div className="mb-8 surface-card rounded-2xl p-6">
              <h1 className="text-2xl font-bold mb-2">Review course schedule</h1>
              <p className="text-slate-300">
                Review the AI-generated schedule below. Edit class titles and summaries, then confirm to generate full content.
              </p>
              {course.description && (
                <p className="text-slate-200/85 mt-3 text-sm bg-slate-950/60 border border-slate-700 rounded-xl px-4 py-3">
                  {course.description}
                </p>
              )}
            </div>

            <ScheduleReviewer courseId={courseId} classes={classes} />
          </>
        )}

        {course.status === "error" && (
          <div className="text-center py-20">
            <p className="text-red-400 text-lg mb-4">Schedule generation failed.</p>
            <Link href="/" className="text-indigo-400 hover:text-indigo-300">Try again</Link>
          </div>
        )}
      </div>
    </main>
  );
}
