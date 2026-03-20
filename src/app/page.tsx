import Link from "next/link";
import { prisma } from "@/lib/prisma";
import GenerateForm from "./GenerateForm";
import { Course } from "@/lib/types";

export const dynamic = "force-dynamic";

async function getCourses(): Promise<Course[]> {
  try {
    const courses = await prisma.course.findMany({
      orderBy: { created_at: "desc" },
      take: 20,
    });
    return courses as unknown as Course[];
  } catch {
    return [];
  }
}

export default async function DashboardPage() {
  const courses = await getCourses();

  return (
    <main className="min-h-screen bg-gray-950 text-white">
      {/* Header */}
      <header className="border-b border-gray-800 px-8 py-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
            <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 3L1 9l11 6 9-4.91V17h2V9L12 3zM5 13.18v4L12 21l7-3.82v-4L12 17l-7-3.82z" />
            </svg>
          </div>
          <span className="text-xl font-bold tracking-tight">TeachMe</span>
          <span className="text-xs text-gray-500 bg-gray-800 px-2 py-0.5 rounded-full">
            Course Generator
          </span>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-8 py-12">
        {/* Hero */}
        <div className="mb-12">
          <h1 className="text-4xl font-bold mb-3">
            Generate a course
          </h1>
          <p className="text-gray-400 text-lg">
            Enter a subject code and AI will produce a complete course with narrated slides.
          </p>
        </div>

        {/* Generate form */}
        <GenerateForm />

        {/* Existing courses */}
        {courses.length > 0 && (
          <section className="mt-16">
            <h2 className="text-xl font-semibold mb-5 text-gray-200">
              Your courses
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {courses.map((course) => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}

function CourseCard({ course }: { course: Course }) {
  const statusColors: Record<string, string> = {
    ready: "bg-emerald-500/20 text-emerald-400",
    generating: "bg-yellow-500/20 text-yellow-400",
    draft: "bg-gray-500/20 text-gray-400",
    error: "bg-red-500/20 text-red-400",
  };

  return (
    <Link
      href={course.status === "ready" ? `/course/${course.id}` : "#"}
      className={`block p-5 rounded-xl border border-gray-800 bg-gray-900 hover:border-indigo-700 transition-colors group ${
        course.status !== "ready" ? "cursor-default" : ""
      }`}
    >
      <div className="flex items-start justify-between mb-3">
        <span className="text-sm font-mono text-indigo-400">
          {course.subject_code}
        </span>
        <span
          className={`text-xs px-2 py-0.5 rounded-full ${
            statusColors[course.status] ?? statusColors.draft
          }`}
        >
          {course.status}
        </span>
      </div>
      <h3 className="font-semibold text-white group-hover:text-indigo-300 transition-colors leading-snug">
        {course.title ?? "Generating…"}
      </h3>
      {course.description && (
        <p className="text-gray-500 text-sm mt-2 line-clamp-2">
          {course.description}
        </p>
      )}
      <p className="text-gray-600 text-xs mt-3">
        {new Date(course.created_at).toLocaleDateString()}
      </p>
    </Link>
  );
}
