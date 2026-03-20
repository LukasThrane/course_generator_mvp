import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const { examId, questions } = await req.json();

  if (!examId) {
    return NextResponse.json({ error: "examId is required" }, { status: 400 });
  }

  if (!Array.isArray(questions)) {
    return NextResponse.json({ error: "questions must be an array" }, { status: 400 });
  }

  const updated = await prisma.exam.update({
    where: { id: examId },
    data: { questions: JSON.parse(JSON.stringify(questions)) },
  });

  return NextResponse.json({ exam: updated });
}
