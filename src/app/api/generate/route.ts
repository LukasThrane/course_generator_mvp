import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createStorageClient } from "@/lib/supabase";
import { generateCourseOutline } from "@/lib/openrouter";
import { synthesizeSpeech, wordIndexToTimestamp } from "@/lib/elevenlabs";
import { HARDCODED_INSTITUTION_ID, HARDCODED_USER_ID } from "@/lib/constants";
import { Cue } from "@/lib/types";

export async function POST(req: NextRequest) {
  const { subjectCode } = await req.json();

  if (!subjectCode) {
    return NextResponse.json({ error: "subjectCode is required" }, { status: 400 });
  }

  const course = await prisma.course.create({
    data: {
      institution_id: HARDCODED_INSTITUTION_ID,
      created_by: HARDCODED_USER_ID,
      subject_code: subjectCode.toUpperCase(),
      status: "generating",
    },
  });

  // Fire and forget — client polls /api/course-status
  generateAndPersist(course.id, subjectCode).catch(async (err) => {
    console.error("Generation failed:", err);
    await prisma.course.update({
      where: { id: course.id },
      data: { status: "error" },
    });
  });

  return NextResponse.json({ courseId: course.id, status: "generating" });
}

async function generateAndPersist(courseId: string, subjectCode: string) {
  const outline = await generateCourseOutline(subjectCode);

  await prisma.course.update({
    where: { id: courseId },
    data: { title: outline.title, description: outline.description },
  });

  const storage = createStorageClient();

  for (const slideOutline of outline.slides) {
    const words = slideOutline.script.trim().split(/\s+/);
    const totalWords = words.length;
    const durationSeconds = Math.ceil((totalWords / 160) * 60);

    const audioBuffer = await synthesizeSpeech(slideOutline.script);

    const fileName = `${courseId}/${slideOutline.position}.mp3`;
    const { error: uploadError } = await storage.storage
      .from("course-audio")
      .upload(fileName, audioBuffer, { contentType: "audio/mpeg", upsert: true });

    if (uploadError) throw new Error(`Upload failed: ${uploadError.message}`);

    const { data: urlData } = storage.storage
      .from("course-audio")
      .getPublicUrl(fileName);

    const timedCues: Cue[] = slideOutline.cues.map((cue) => ({
      type: cue.type,
      ts: wordIndexToTimestamp(cue.at_word, totalWords, durationSeconds),
      content: cue.content,
    }));

    await prisma.slide.create({
      data: {
        course_id: courseId,
        position: slideOutline.position,
        title: slideOutline.title,
        script: slideOutline.script,
        audio_url: urlData.publicUrl,
        duration_seconds: durationSeconds,
        cues: timedCues as object[],
      },
    });
  }

  await prisma.course.update({
    where: { id: courseId },
    data: { status: "ready" },
  });
}
