import Link from "next/link";
import { prisma } from "@/lib/prisma";
import GenerateForm from "./GenerateForm";
import type { Course } from "@/lib/types";

export const dynamic = "force-dynamic";

async function getCourses(): Promise<Course[]> {
  try {
    const courses = await prisma.course.findMany({
      orderBy: { created_at: "desc" },
      include: { classes: { select: { id: true } } },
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
    <main className="min-h-screen text-white">
      <header className="border-b border-slate-800/80 px-6 lg:px-8 py-4 flex items-center justify-between backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-500/90 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 3L1 9l11 6 9-4.91V17h2V9L12 3zM5 13.18v4L12 21l7-3.82v-4L12 17l-7-3.82z" />
            </svg>
          </div>
          <span className="text-xl font-semibold tracking-tight">TeachMe Studio</span>
          <span className="text-xs teacher-chip px-2 py-0.5 rounded-full">
            Teacher Dashboard
          </span>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-6 lg:px-8 py-10">
        <div className="surface-card rounded-2xl p-8 mb-10">
          <p className="text-sky-300 text-sm font-medium mb-2">Curriculum Builder</p>
          <h1 className="text-4xl font-semibold mb-3 leading-tight">Design complete classes faster</h1>
          <p className="text-slate-300 max-w-3xl leading-relaxed">
            Start with your course code and teaching goals. TeachMe drafts a full schedule, detailed lessons,
            slide-ready scripts, and a final exam while you keep full pedagogical control.
          </p>
        </div>

        <GenerateForm />

        {courses.length > 0 && (
          <section className="mt-14">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-slate-100">Your course workspace</h2>
              <span className="text-xs text-slate-400">{courses.length} courses</span>
            </div>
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

function CourseCard({ course }: { course: Course & { classes?: { id: string }[] } }) {
  const statusConfig: Record<string, { color: string; label: string }> = {
    ready: { color: "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30", label: "Ready" },
    generating: { color: "bg-amber-500/15 text-amber-300 border border-amber-500/30", label: "Generating..." },
    schedule_review: { color: "bg-sky-500/15 text-sky-300 border border-sky-500/30", label: "Review schedule" },
    draft: { color: "bg-slate-500/15 text-slate-300 border border-slate-500/30", label: "Draft" },
    error: { color: "bg-red-500/15 text-red-300 border border-red-500/30", label: "Error" },
  };

  const status = statusConfig[course.status] ?? statusConfig.draft;
  const classCount = course.classes?.length ?? 0;

  let href = "#";
  if (course.status === "ready") href = `/course/${course.id}`;
  else if (course.status === "schedule_review") href = `/course/${course.id}/review`;
  else if (course.status === "generating") href = `/course/${course.id}`;

  return (
    <Link
      href={href}
      className={`block p-5 rounded-2xl surface-card hover:border-indigo-400/60 transition-all group ${
        course.status === "error" || course.status === "draft" ? "opacity-70" : ""
      }`}
    >
      <div className="flex items-start justify-between mb-3">
        <span className="text-sm font-mono text-sky-300">{course.course_code}</span>
        <span className={`text-xs px-2 py-0.5 rounded-full ${status.color}`}>
          {status.label}
        </span>
      </div>
      <h3 className="font-semibold text-white group-hover:text-indigo-300 transition-colors leading-snug">
        {course.title ?? "Generating..."}
      </h3>
      <p className="text-slate-400 text-xs mt-1 capitalize">{course.level.replace("_", " ")}</p>
      {course.description && (
        <p className="text-slate-300/85 text-sm mt-2 line-clamp-2">{course.description}</p>
      )}
      <div className="flex items-center gap-3 mt-3 text-xs text-slate-400">
        {classCount > 0 && <span>{classCount} classes</span>}
        <span>{new Date(course.created_at).toLocaleDateString()}</span>
      </div>
    </Link>
  );
}
