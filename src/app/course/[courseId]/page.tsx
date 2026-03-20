import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import type { Course, CourseClass, Exam } from "@/lib/types";
import CourseStatusPoller from "./CourseStatusPoller";

interface Props {
  params: Promise<{ courseId: string }>;
}

async function getCourse(courseId: string): Promise<Course | null> {
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    include: {
      classes: { orderBy: { position: "asc" } },
      exam: true,
    },
  });
  return course as unknown as Course | null;
}

export const dynamic = "force-dynamic";

export default async function CoursePage({ params }: Props) {
  const { courseId } = await params;
  const course = await getCourse(courseId);

  if (!course) notFound();

  if (course.status === "schedule_review") {
    const { redirect } = await import("next/navigation");
    redirect(`/course/${courseId}/review`);
  }

  const classes = (course.classes ?? []) as CourseClass[];
  const exam = course.exam as Exam | null;

  return (
    <main className="min-h-screen text-white">
      <header className="border-b border-slate-800/80 px-6 lg:px-8 py-4 flex items-center gap-4 backdrop-blur-sm">
        <Link href="/" className="text-gray-400 hover:text-white transition-colors">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </Link>
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-sm font-mono text-sky-300 flex-shrink-0">{course.course_code}</span>
          <span className="text-white font-semibold truncate">{course.title ?? "Generating..."}</span>
        </div>
        <div className="flex-1" />
        {course.status === "ready" && (
          <div className="flex items-center gap-2">
            <Link
              href={`/course/${courseId}/edit`}
              className="text-sm px-4 py-2 border border-slate-700 hover:border-indigo-400 rounded-lg transition-colors text-slate-300 hover:text-white"
            >
              Edit course
            </Link>
            <form action="/api/course-delete" method="post" className="m-0">
              <input type="hidden" name="courseId" value={courseId} />
              <button
                type="submit"
                className="text-sm px-4 py-2 border border-red-900/80 hover:border-red-500 rounded-lg transition-colors text-red-300 hover:text-red-200"
              >
                Delete
              </button>
            </form>
          </div>
        )}
      </header>

      {course.status === "generating" && (
        <div className="max-w-4xl mx-auto px-8">
          <CourseStatusPoller courseId={courseId} />
        </div>
      )}

      {course.status === "error" && (
        <div className="text-center py-20 max-w-4xl mx-auto px-8">
          <p className="text-red-400 text-lg mb-4">Generation failed.</p>
          <Link href="/" className="text-indigo-400 hover:text-indigo-300">Try again</Link>
        </div>
      )}

      {course.status === "ready" && (
        <div className="flex max-w-7xl mx-auto">
          {/* Sidebar */}
          <aside className="hidden lg:block w-72 border-r border-slate-800/80 min-h-[calc(100vh-65px)] p-5 flex-shrink-0 bg-slate-950/30">
            <div className="mb-6">
              <p className="text-xs text-slate-400 uppercase tracking-wider mb-2 font-medium">Course</p>
              <p className="text-sm text-slate-100 font-medium">{course.title}</p>
              <p className="text-xs text-slate-400 mt-1">{classes.length} classes</p>
            </div>

            <nav className="space-y-1">
              <p className="text-xs text-slate-400 uppercase tracking-wider mb-2 font-medium">Classes</p>
              {classes.map((cls, i) => (
                <Link
                  key={cls.id}
                  href={`/course/${courseId}/class/${cls.position}`}
                  className="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-slate-800/60 transition-colors text-sm group"
                >
                  <span className="text-indigo-300 font-mono w-5 text-right flex-shrink-0 text-xs">{i + 1}</span>
                  <span className="text-slate-300 group-hover:text-white truncate">{cls.title}</span>
                </Link>
              ))}

              {exam && (
                <>
                  <div className="border-t border-slate-800 my-3" />
                  <Link
                    href={`/course/${courseId}/exam`}
                    className="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-slate-800/60 transition-colors text-sm group"
                  >
                    <svg className="w-4 h-4 text-amber-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                    </svg>
                    <span className="text-slate-300 group-hover:text-white">Course Exam</span>
                  </Link>
                </>
              )}
            </nav>
          </aside>

          {/* Main content */}
          <div className="flex-1 px-6 lg:px-10 py-8 max-w-4xl">
            {course.description && (
              <p className="text-slate-200 mb-8 text-lg leading-relaxed">{course.description}</p>
            )}

            <div className="flex items-center gap-4 mb-6">
              <h2 className="text-lg font-semibold text-slate-100">Classes</h2>
              <span className="text-xs text-slate-300 bg-slate-800 px-2 py-0.5 rounded-full">
                {classes.length} total
              </span>
            </div>

            <div className="space-y-3">
              {classes.map((cls, i) => (
                <Link
                  key={cls.id}
                  href={`/course/${courseId}/class/${cls.position}`}
                  className="block p-5 rounded-2xl surface-card hover:border-indigo-400/60 transition-all group"
                >
                  <div className="flex items-start gap-4">
                    <span className="text-indigo-300 font-mono text-sm w-6 pt-0.5 flex-shrink-0 text-right">
                      {i + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-slate-100 group-hover:text-indigo-200 transition-colors">
                        {cls.title}
                      </h3>
                      <p className="text-slate-300/90 text-sm mt-1 line-clamp-2">{cls.summary}</p>

                      <div className="flex items-center gap-4 mt-3 text-xs text-slate-400">
                        {Array.isArray(cls.slides) && cls.slides.length > 0 && (
                          <span>{cls.slides.length} slides</span>
                        )}
                        {Array.isArray(cls.exercises) && cls.exercises.length > 0 && (
                          <span>{cls.exercises.length} exercises</span>
                        )}
                        {Array.isArray(cls.learning_objectives) && cls.learning_objectives.length > 0 && (
                          <span>{cls.learning_objectives.length} objectives</span>
                        )}
                      </div>
                    </div>
                    <svg className="w-4 h-4 text-slate-500 group-hover:text-indigo-300 transition-colors mt-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </Link>
              ))}
            </div>

            {/* Mobile exam link */}
            {exam && (
              <div className="mt-8 lg:hidden">
                <Link
                  href={`/course/${courseId}/exam`}
                  className="block p-5 rounded-xl bg-amber-950/20 border border-amber-900/30 hover:border-amber-700/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <svg className="w-5 h-5 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                    </svg>
                    <span className="font-medium text-amber-300">Take Course Exam</span>
                    <span className="text-xs text-amber-500/60 ml-auto">
                      {(exam.questions as unknown[]).length} questions
                    </span>
                  </div>
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
