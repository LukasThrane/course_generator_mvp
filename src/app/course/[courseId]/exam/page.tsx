import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import type { ExamQuestion } from "@/lib/types";
import ExamClient from "./ExamClient";

interface Props {
  params: Promise<{ courseId: string }>;
}

export const dynamic = "force-dynamic";

export default async function ExamPage({ params }: Props) {
  const { courseId } = await params;

  const course = await prisma.course.findUnique({
    where: { id: courseId },
    include: {
      exam: true,
      classes: { orderBy: { position: "asc" }, select: { position: true, title: true } },
    },
  });

  if (!course || !course.exam) notFound();

  const questions = course.exam.questions as unknown as ExamQuestion[];
  const classMap: Record<number, string> = {};
  course.classes.forEach((c) => {
    classMap[c.position] = c.title;
  });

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
          <span className="text-slate-600">/</span>
          <span className="text-white font-semibold">Course Exam</span>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-6 lg:px-8 py-8">
        <div className="mb-8 surface-card rounded-2xl p-6">
          <h1 className="text-2xl font-bold mb-2">Course Exam</h1>
          <p className="text-slate-300">
            {questions.length} questions covering all classes. Answer each question and check your understanding.
          </p>
        </div>

        <ExamClient questions={questions} classMap={classMap} />
      </div>
    </main>
  );
}
