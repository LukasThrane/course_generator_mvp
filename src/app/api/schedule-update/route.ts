import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const { courseId, classes } = await req.json();

  if (!courseId || !Array.isArray(classes)) {
    return NextResponse.json(
      { error: "courseId and classes array are required" },
      { status: 400 },
    );
  }

  const activeClasses = classes.filter((cls) => cls?.id && !cls?.removed);

  for (let index = 0; index < activeClasses.length; index++) {
    const cls = activeClasses[index];
    await prisma.courseClass.update({
      where: { id: cls.id },
      data: {
        title: cls.title?.trim() ?? undefined,
        summary: cls.summary?.trim() ?? undefined,
        position: index,
      },
    });
  }

  const removedIds = classes.filter((cls) => cls?.id && cls?.removed).map((cls) => cls.id);
  if (removedIds.length > 0) {
    await prisma.courseClass.deleteMany({
      where: { course_id: courseId, id: { in: removedIds } },
    });
  }

  await prisma.course.update({
    where: { id: courseId },
    data: { num_classes: activeClasses.length },
  });

  return NextResponse.json({ ok: true });
}
