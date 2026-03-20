import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { classId, summary, exercises, slides, script, learning_objectives, key_concepts } = body;

  if (!classId) {
    return NextResponse.json({ error: "classId is required" }, { status: 400 });
  }

  const data: Record<string, unknown> = {};

  if (typeof summary === "string" && summary.trim()) {
    data.summary = summary.trim();
  }

  if (Array.isArray(exercises)) {
    data.exercises = exercises.map((x: unknown) => String(x).trim()).filter(Boolean).slice(0, 20);
  }

  if (Array.isArray(slides)) {
    data.slides = slides;
  }

  if (typeof script === "string") {
    data.script = script;
  }

  if (Array.isArray(learning_objectives)) {
    data.learning_objectives = learning_objectives
      .map((x: unknown) => String(x).trim())
      .filter(Boolean);
  }

  if (Array.isArray(key_concepts)) {
    data.key_concepts = key_concepts;
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "No valid fields to update" }, { status: 400 });
  }

  const updated = await prisma.courseClass.update({
    where: { id: classId },
    data,
  });

  return NextResponse.json({ class: updated });
}
