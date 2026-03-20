import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Course, Slide } from "@/lib/types";
import SlideEditor from "@/components/editor/SlideEditor";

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

export default async function EditCoursePage({ params }: Props) {
  const { courseId } = await params;
  const course = await getCourse(courseId);

  if (!course || course.status !== "ready") notFound();

  const slides = (course.slides ?? []) as Slide[];

  return (
    <main className="min-h-screen bg-gray-950 text-white">
      <header className="border-b border-gray-800 px-8 py-4 flex items-center gap-4">
        <Link
          href={`/course/${courseId}`}
          className="text-gray-400 hover:text-white transition-colors"
        >
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 19l-7-7 7-7"
            />
          </svg>
        </Link>
        <div>
          <span className="text-sm font-mono text-indigo-400 mr-3">
            {course.subject_code}
          </span>
          <span className="text-white font-semibold">{course.title}</span>
        </div>
        <span className="ml-2 text-xs text-yellow-400 bg-yellow-400/10 px-2 py-0.5 rounded-full">
          Edit mode
        </span>
      </header>

      <div className="max-w-4xl mx-auto px-8 py-10">
        <div className="mb-8">
          <h1 className="text-2xl font-bold mb-2">Edit slides</h1>
          <p className="text-gray-400">
            Adjust the manuscript for any slide and regenerate its audio.
            Changes are saved with full revision history.
          </p>
        </div>

        <div className="space-y-6">
          {slides.map((slide, i) => (
            <SlideEditor key={slide.id} slide={slide} index={i} />
          ))}
        </div>
      </div>
    </main>
  );
}
