import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateCourseSchedule } from "@/lib/openrouter";
import { HARDCODED_INSTITUTION_ID, HARDCODED_USER_ID } from "@/lib/constants";

export async function POST(req: NextRequest) {
  const { courseCode, desiredContent, level, numClasses } = await req.json();

  if (!courseCode || !desiredContent || !level) {
    return NextResponse.json(
      { error: "courseCode, desiredContent, and level are required" },
      { status: 400 },
    );
  }

  const clampedNum = Math.min(12, Math.max(8, Number(numClasses) || 10));

  let course;
  try {
    course = await prisma.course.create({
      data: {
        institution_id: HARDCODED_INSTITUTION_ID,
        created_by: HARDCODED_USER_ID,
        course_code: courseCode.trim(),
        level: level.trim(),
        num_classes: clampedNum,
        status: "generating",
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create course";
    return NextResponse.json({ error: message }, { status: 500 });
  }

  generateScheduleAsync(course.id, {
    courseCode: courseCode.trim(),
    desiredContent: desiredContent.trim(),
    level: level.trim(),
    numClasses: clampedNum,
  }).catch(async (err) => {
    console.error("Schedule generation failed:", err);
    await prisma.course.update({
      where: { id: course.id },
      data: { status: "error" },
    });
  });

  return NextResponse.json({ courseId: course.id, status: "generating" });
}

async function generateScheduleAsync(
  courseId: string,
  params: { courseCode: string; desiredContent: string; level: string; numClasses: number },
) {
  const schedule = await generateCourseSchedule(params);

  await prisma.course.update({
    where: { id: courseId },
    data: { title: schedule.title, description: schedule.description },
  });

  const startDate = new Date();
  const weekMs = 7 * 24 * 60 * 60 * 1000;

  const normalized = schedule.classes.slice(0, params.numClasses).map((c, i) => ({
    ...c,
    position: i,
  }));

  for (const cls of normalized) {
    await prisma.courseClass.create({
      data: {
        course_id: courseId,
        position: cls.position,
        title: cls.title,
        summary: cls.summary,
        scheduled_date: new Date(startDate.getTime() + cls.position * weekMs)
          .toISOString()
          .slice(0, 10),
      },
    });
  }

  await prisma.course.update({
    where: { id: courseId },
    data: { status: "schedule_review" },
  });
}
