import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import type { Course, CourseClass, Exam } from "@/lib/types";
import ClassEditor from "@/components/editor/ClassEditor";
import ExamEditor from "./ExamEditor";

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

export default async function EditCoursePage({ params }: Props) {
  const { courseId } = await params;
  const course = await getCourse(courseId);

  if (!course || course.status !== "ready") notFound();

  const classes = (course.classes ?? []) as CourseClass[];
  const exam = course.exam as Exam | null;

  return (
    <main className="min-h-screen text-white">
      <header className="border-b border-slate-800/80 px-6 lg:px-8 py-4 flex items-center gap-4">
        <Link href={`/course/${courseId}`} className="text-gray-400 hover:text-white transition-colors">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </Link>
        <div className="flex items-center gap-3">
          <span className="text-sm font-mono text-sky-300">{course.course_code}</span>
          <span className="text-white font-semibold">{course.title}</span>
        </div>
        <span className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded-full">
          Edit mode
        </span>
      </header>

      <div className="max-w-5xl mx-auto px-6 lg:px-8 py-8">
        <div className="mb-8 surface-card rounded-2xl p-6">
          <h1 className="text-2xl font-bold mb-2">Edit course content</h1>
          <p className="text-slate-300">
            Edit class summaries, slides, scripts, objectives, concepts, exercises, and exam questions.
          </p>
        </div>

        <div className="space-y-4">
          {classes.map((cls, i) => (
            <ClassEditor key={cls.id} classItem={cls} index={i} />
          ))}
        </div>

        {exam && <ExamEditor examId={exam.id} initialQuestions={exam.questions} />}
      </div>
    </main>
  );
}
