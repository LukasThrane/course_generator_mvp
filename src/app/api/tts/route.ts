import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createStorageClient } from "@/lib/supabase";
import { synthesizeSpeech, wordIndexToTimestamp } from "@/lib/elevenlabs";
import { HARDCODED_USER_ID } from "@/lib/constants";
import { Cue } from "@/lib/types";

export async function POST(req: NextRequest) {
  const { slideId, script, cues } = await req.json();

  if (!slideId || !script) {
    return NextResponse.json({ error: "slideId and script are required" }, { status: 400 });
  }

  const slide = await prisma.slide.findUnique({ where: { id: slideId } });
  if (!slide) {
    return NextResponse.json({ error: "Slide not found" }, { status: 404 });
  }

  // Save revision before overwriting
  await prisma.slideRevision.create({
    data: {
      slide_id: slideId,
      script: slide.script,
      cues: slide.cues ?? [],
      revised_by: HARDCODED_USER_ID,
    },
  });

  const words = script.trim().split(/\s+/);
  const totalWords = words.length;
  const durationSeconds = Math.ceil((totalWords / 160) * 60);

  const audioBuffer = await synthesizeSpeech(script);

  const storage = createStorageClient();
  const fileName = `${slide.course_id}/${slide.position}.mp3`;

  const { error: uploadError } = await storage.storage
    .from("course-audio")
    .upload(fileName, audioBuffer, { contentType: "audio/mpeg", upsert: true });

  if (uploadError) {
    return NextResponse.json({ error: `Upload failed: ${uploadError.message}` }, { status: 500 });
  }

  const { data: urlData } = storage.storage
    .from("course-audio")
    .getPublicUrl(fileName);

  const rawCues = (cues ?? (slide.cues as unknown as Cue[])) as Array<Cue & { at_word?: number }>;
  const timedCues: Cue[] = rawCues.map((cue) => ({
    type: cue.type,
    ts:
      cue.at_word !== undefined
        ? wordIndexToTimestamp(cue.at_word, totalWords, durationSeconds)
        : cue.ts ?? 0,
    content: cue.content,
  }));

  const updated = await prisma.slide.update({
    where: { id: slideId },
    data: {
      script,
      audio_url: urlData.publicUrl,
      duration_seconds: durationSeconds,
      cues: timedCues as object[],
    },
  });

  return NextResponse.json({ slide: updated });
}
