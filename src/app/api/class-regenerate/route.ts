import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateClassContent, type CourseClassDraft } from "@/lib/openrouter";
import type { KeyConcept } from "@/lib/types";

export async function POST(req: NextRequest) {
  const { classId } = await req.json();

  if (!classId) {
    return NextResponse.json({ error: "classId is required" }, { status: 400 });
  }

  const cls = await prisma.courseClass.findUnique({
    where: { id: classId },
    include: { course: true },
  });

  if (!cls || !cls.course.title) {
    return NextResponse.json({ error: "Class or course not found" }, { status: 404 });
  }

  let previousDraft: CourseClassDraft | undefined;
  if (cls.position > 0) {
    const prev = await prisma.courseClass.findFirst({
      where: { course_id: cls.course_id, position: cls.position - 1 },
    });
    if (prev) {
      previousDraft = {
        position: prev.position,
        title: prev.title,
        summary: prev.summary,
        lecture_notes: prev.lecture_notes,
        key_formulas: prev.key_formulas as string[],
        learning_objectives: prev.learning_objectives as string[],
        key_concepts: prev.key_concepts as unknown as KeyConcept[],
        slides: prev.slides as unknown as CourseClassDraft["slides"],
        script: prev.script,
        exercises: prev.exercises as string[],
      };
    }
  }

  const totalClasses = await prisma.courseClass.count({ where: { course_id: cls.course_id } });

  const draft = await generateClassContent({
    courseTitle: cls.course.title,
    courseDescription: cls.course.description ?? "",
    courseCode: cls.course.course_code,
    desiredContent: cls.course.description ?? "",
    level: cls.course.level,
    classEntry: {
      position: cls.position,
      title: cls.title,
      summary: cls.summary,
      topics: [],
    },
    totalClasses,
    previousClass: previousDraft,
  });

  const updated = await prisma.courseClass.update({
    where: { id: classId },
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

  return NextResponse.json({ class: updated });
}
