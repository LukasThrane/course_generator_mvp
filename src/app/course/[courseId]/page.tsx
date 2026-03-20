import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Course, Slide } from "@/lib/types";
import CoursePlayer from "@/components/player/CoursePlayer";
import CourseStatusPoller from "./CourseStatusPoller";

interface Props {
  params: Promise<{ courseId: string }>;
}

async function getCourse(courseId: string): Promise<Course | null> {
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    include: { slides: { orderBy: { position: "asc" } } },
  });
  return course as unknown as Course | null;
}

export default async function CoursePage({ params }: Props) {
  const { courseId } = await params;
  const course = await getCourse(courseId);

  if (!course) notFound();

  const slides = (course.slides ?? []) as Slide[];

  return (
    <main className="min-h-screen bg-gray-950 text-white">
      {/* Header */}
      <header className="border-b border-gray-800 px-8 py-4 flex items-center gap-4">
        <Link href="/" className="text-gray-400 hover:text-white transition-colors">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </Link>
        <div>
          <span className="text-sm font-mono text-indigo-400 mr-3">
            {course.subject_code}
          </span>
          <span className="text-white font-semibold">
            {course.title ?? "Generating…"}
          </span>
        </div>
        <div className="flex-1" />
        {course.status === "ready" && (
          <Link
            href={`/course/${courseId}/edit`}
            className="text-sm px-4 py-2 border border-gray-700 hover:border-indigo-500 rounded-lg transition-colors text-gray-300 hover:text-white"
          >
            Edit course
          </Link>
        )}
      </header>

      <div className="max-w-5xl mx-auto px-8 py-10">
        {course.status === "generating" && (
          <CourseStatusPoller courseId={courseId} />
        )}

        {course.status === "error" && (
          <div className="text-center py-20">
            <p className="text-red-400 text-lg mb-4">Generation failed.</p>
            <Link href="/" className="text-indigo-400 hover:text-indigo-300">
              Try again
            </Link>
          </div>
        )}

        {course.status === "ready" && slides.length > 0 && (
          <>
            {course.description && (
              <p className="text-gray-400 mb-8 text-lg">{course.description}</p>
            )}
            <CoursePlayer slides={slides} />

            {/* Slide outline */}
            <section className="mt-10">
              <h2 className="text-lg font-semibold mb-4 text-gray-300">
                Course outline
              </h2>
              <ol className="space-y-2">
                {slides.map((slide, i) => (
                  <li
                    key={slide.id}
                    className="flex items-center gap-4 p-4 rounded-xl bg-gray-900 border border-gray-800"
                  >
                    <span className="text-indigo-500 font-mono text-sm w-5 flex-shrink-0">
                      {i + 1}
                    </span>
                    <span className="font-medium text-gray-200">
                      {slide.title}
                    </span>
                    <span className="ml-auto text-gray-600 text-sm tabular-nums">
                      {slide.duration_seconds
                        ? `${Math.round(slide.duration_seconds)}s`
                        : ""}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          </>
        )}
      </div>
    </main>
  );
}
