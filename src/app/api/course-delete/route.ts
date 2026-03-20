import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  // Supports both JSON bodies and form posts.
  const contentType = req.headers.get("content-type") ?? "";
  let courseId: string | null = null;

  if (contentType.includes("application/json")) {
    const body = await req.json();
    courseId = body?.courseId ?? null;
  } else {
    const form = await req.formData();
    courseId = form.get("courseId") as string | null;
  }

  if (!courseId) {
    return NextResponse.json({ error: "courseId is required" }, { status: 400 });
  }

  await prisma.course.delete({ where: { id: courseId } });

  return NextResponse.redirect(new URL("/", req.url));
}

