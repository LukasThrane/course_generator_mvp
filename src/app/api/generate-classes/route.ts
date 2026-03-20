import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  generateClassContent,
  generateExam,
  type CourseClassDraft,
} from "@/lib/openrouter";
import type { KeyConcept } from "@/lib/types";

export async function POST(req: NextRequest) {
  const { courseId } = await req.json();

  if (!courseId) {
    return NextResponse.json({ error: "courseId is required" }, { status: 400 });
  }

  const course = await prisma.course.findUnique({
    where: { id: courseId },
    include: { classes: { orderBy: { position: "asc" } } },
  });

  if (!course) {
    return NextResponse.json({ error: "Course not found" }, { status: 404 });
  }

  await prisma.course.update({
    where: { id: courseId },
    data: { status: "generating" },
  });

  generateAllContent(courseId).catch(async (err) => {
    console.error("Content generation failed:", err);
    await prisma.course.update({
      where: { id: courseId },
      data: { status: "error" },
    });
  });

  return NextResponse.json({ status: "generating" });
}

async function generateAllContent(courseId: string) {
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    include: { classes: { orderBy: { position: "asc" } } },
  });

  if (!course || !course.title) throw new Error("Course or title missing");

  let previousDraft: CourseClassDraft | undefined;

  for (const cls of course.classes) {
    const classEntry = {
      position: cls.position,
      title: cls.title,
      summary: cls.summary,
      topics: [],
    };

    const draft = await generateClassContent({
      courseTitle: course.title,
      courseDescription: course.description ?? "",
      courseCode: course.course_code,
      desiredContent: course.description ?? "",
      level: course.level,
      classEntry,
      totalClasses: course.classes.length,
      previousClass: previousDraft,
    });

    await prisma.courseClass.update({
      where: { id: cls.id },
      data: {
        title: draft.title,
        summary: draft.summary,
        lecture_notes: draft.lecture_notes,
        key_formulas: draft.key_formulas ?? [],
        learning_objectives: draft.learning_objectives ?? [],
        key_concepts: JSON.parse(JSON.stringify(draft.key_concepts ?? [])),
        slides: JSON.parse(JSON.stringify(draft.slides ?? [])),
        script: draft.script ?? "",
        exercises: draft.exercises ?? [],
      },
    });

    previousDraft = draft;
  }

  const classesForExam = await prisma.courseClass.findMany({
    where: { course_id: courseId },
    orderBy: { position: "asc" },
  });

  const examQuestions = await generateExam({
    courseTitle: course.title,
    courseCode: course.course_code,
    level: course.level,
    classes: classesForExam.map((c) => ({
      position: c.position,
      title: c.title,
      summary: c.summary,
      key_concepts: (c.key_concepts ?? []) as unknown as KeyConcept[],
      learning_objectives: (c.learning_objectives ?? []) as string[],
    })),
  });

  await prisma.exam.upsert({
    where: { course_id: courseId },
    create: {
      course_id: courseId,
      questions: JSON.parse(JSON.stringify(examQuestions)),
    },
    update: {
      questions: JSON.parse(JSON.stringify(examQuestions)),
    },
  });

  await prisma.course.update({
    where: { id: courseId },
    data: { status: "ready" },
  });
}
