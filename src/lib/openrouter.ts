import OpenAI from "openai";
import type { Slide, KeyConcept, ExamQuestion } from "./types";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

export const openrouter = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENROUTER_API_KEY!,
  defaultHeaders: {
    "HTTP-Referer": "https://teachme.io",
    "X-Title": "TeachMe Course Generator",
  },
});

export const GENERATION_MODEL = "anthropic/claude-3.5-sonnet";
const execFileAsync = promisify(execFile);

export interface CourseSchedule {
  title: string;
  description: string;
  classes: ClassScheduleItem[];
}

export interface ClassScheduleItem {
  position: number;
  title: string;
  summary: string;
  topics: string[];
}

export interface CourseClassDraft {
  position: number;
  title: string;
  summary: string;
  lecture_notes: string;
  key_formulas: string[];
  learning_objectives: string[];
  key_concepts: KeyConcept[];
  slides: Slide[];
  script: string;
  exercises: string[];
}

function parseModelJson<T>(content: string, context: string): T {
  let trimmed = content.trim();
  if (!trimmed) {
    throw new Error(`${context}: OpenRouter returned empty response`);
  }

  try {
    return JSON.parse(trimmed) as T;
  } catch {
    trimmed = trimmed.replace(/^```(?:json)?/i, "").replace(/```$/i, "").trim();
    const firstBrace = trimmed.indexOf("{");
    const lastBrace = trimmed.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
      const extracted = trimmed.slice(firstBrace, lastBrace + 1);
      try {
        return JSON.parse(extracted) as T;
      } catch {
        // fall through
      }
    }

    const snippet = content.trim().slice(0, 800);
    throw new Error(`${context}: invalid JSON. Snippet: ${snippet}`);
  }
}

async function createChatCompletionWithFallback(params: {
  model: string;
  messages: { role: "user"; content: string }[];
  temperature: number;
}): Promise<string> {
  const { model, messages, temperature } = params;

  try {
    const response = await openrouter.chat.completions.create({
      model,
      messages,
      temperature,
    });
    return response.choices[0].message.content ?? "";
  } catch (err) {
    // Some environments fail on Node's HTTPS transport while curl works.
    const message = err instanceof Error ? err.message : String(err);
    const likelyNetworkIssue =
      message.includes("Connection error") ||
      message.includes("fetch failed") ||
      message.includes("ETIMEDOUT");

    if (!likelyNetworkIssue) {
      throw err;
    }

    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      throw new Error("OPENROUTER_API_KEY is missing");
    }

    const payload = JSON.stringify({ model, messages, temperature });
    let stdout = "";
    let stderr = "";
    try {
      const result = await execFileAsync("curl", [
      "-sS",
      "--connect-timeout",
      "20",
      "--max-time",
      "240",
      "--retry",
      "2",
      "--retry-delay",
      "2",
      "https://openrouter.ai/api/v1/chat/completions",
      "-H",
      `Authorization: Bearer ${apiKey}`,
      "-H",
      "Content-Type: application/json",
      "-H",
      "HTTP-Referer: https://teachme.io",
      "-H",
      "X-Title: TeachMe Course Generator",
      "-d",
      payload,
      ]);
      stdout = result.stdout;
      stderr = result.stderr;
    } catch (curlErr) {
      const stderrText =
        typeof curlErr === "object" && curlErr && "stderr" in curlErr
          ? String((curlErr as { stderr?: string }).stderr ?? "")
          : "";
      const safeError = stderrText.trim() || "curl execution failed";
      throw new Error(`OpenRouter curl fallback failed: ${safeError}`);
    }

    if (stderr && stderr.trim()) {
      throw new Error(`OpenRouter curl fallback failed: ${stderr.trim()}`);
    }

    const parsed = JSON.parse(stdout) as {
      error?: { message?: string };
      choices?: Array<{ message?: { content?: string | null } }>;
    };

    if (parsed.error?.message) {
      throw new Error(`OpenRouter error: ${parsed.error.message}`);
    }

    const content = parsed.choices?.[0]?.message?.content ?? "";
    if (!content) {
      throw new Error("OpenRouter curl fallback returned empty content");
    }

    return content;
  }
}

export async function generateCourseSchedule(params: {
  courseCode: string;
  desiredContent: string;
  level: string;
  numClasses: number;
}): Promise<CourseSchedule> {
  const { courseCode, desiredContent, level, numClasses } = params;

  const prompt = `You are an expert curriculum designer creating an e-learning course for a university-level platform.

Design a comprehensive course schedule for:
- Course code: "${courseCode}"
- Academic level: "${level}"
- Content focus: "${desiredContent}"

Return ONLY valid JSON (no markdown fences, no explanation) matching this schema:
{
  "title": "string — full course title (academic style, e.g. 'Introduction to Plate Tectonics and Earth Science')",
  "description": "string — 2-3 sentence course description covering scope, prerequisites, and learning goals",
  "classes": [
    {
      "position": 0,
      "title": "string — descriptive class title",
      "summary": "string — 2-3 sentence summary of what students will learn in this class",
      "topics": ["string — specific topic 1", "string — specific topic 2", "..."]
    }
  ]
}

Rules:
- Generate exactly ${numClasses} classes.
- positions must be integers 0 through ${numClasses - 1} in order.
- Each class should have 3-5 specific topics.
- First class should be an introduction/foundations class.
- Last class should be a review/synthesis class.
- Build complexity progressively — each class should build on the previous.
- Titles and content must align tightly with the content focus.
- Write in clear, natural English suitable for academic instruction.`;

  const content = await createChatCompletionWithFallback({
    model: GENERATION_MODEL,
    messages: [{ role: "user", content: prompt }],
    temperature: 0.7,
  });
  return parseModelJson<CourseSchedule>(content, "courseSchedule");
}

export async function generateClassContent(params: {
  courseTitle: string;
  courseDescription: string;
  courseCode: string;
  desiredContent: string;
  level: string;
  classEntry: ClassScheduleItem;
  totalClasses: number;
  previousClass?: CourseClassDraft;
}): Promise<CourseClassDraft> {
  const {
    courseTitle,
    courseDescription,
    courseCode,
    desiredContent,
    level,
    classEntry,
    totalClasses,
    previousClass,
  } = params;

  const prompt = `You are creating complete class content for an e-learning platform. This is class ${classEntry.position + 1} of ${totalClasses}.

Course context:
- Course: "${courseTitle}" (${courseCode})
- Description: "${courseDescription}"
- Level: "${level}"
- Focus: "${desiredContent}"

This class:
- Title: "${classEntry.title}"
- Summary: "${classEntry.summary}"
- Topics to cover: ${JSON.stringify(classEntry.topics)}

${previousClass ? `Previous class for continuity:
- Title: "${previousClass.title}"
- Summary: "${previousClass.summary}"` : "This is the first class in the course."}

Return ONLY valid JSON (no markdown fences) matching this exact schema:
{
  "position": ${classEntry.position},
  "title": "string — class title",
  "summary": "string — refined 2-3 sentence summary",
  "learning_objectives": [
    "string — specific measurable objective (start with action verb: Explain, Analyze, Compare, etc.)"
  ],
  "key_concepts": [
    { "term": "string — concept name", "definition": "string — clear 1-2 sentence definition" }
  ],
  "lecture_notes": "string — detailed lesson content (600-1200 words). Structured with clear sections, explanations, examples, and transitions.",
  "key_formulas": ["string — formula or key equation if applicable"],
  "slides": [
    {
      "position": 0,
      "title": "string — slide title",
      "bullets": ["string — key point 1", "string — key point 2", "..."],
      "speakerNotes": "string — what the instructor would say (3-5 sentences, conversational tone for voiceover)",
      "layout": "title | bullets | bullets_image | summary"
    }
  ],
  "script": "string — full voiceover script for the entire class (combines all slide speaker notes into a flowing narrative, 800-1500 words)",
  "exercises": ["string — practice exercise 1", "string — practice exercise 2", "string — practice exercise 3"]
}

Rules:
- Generate 3-5 learning objectives per class.
- Generate 4-8 key concepts per class.
- Generate 6-10 slides per class.
- First slide should use "title" layout, last slide should use "summary" layout.
- Middle slides use "bullets" or "bullets_image" layouts.
- Each slide should have 3-5 bullet points.
- Speaker notes should be conversational and educational, as if a lecturer is presenting.
- The script should read naturally as a continuous voiceover.
- Generate 3-4 exercises that test the learning objectives.
- All content must be accurate and appropriate for the academic level.`;

  const content = await createChatCompletionWithFallback({
    model: GENERATION_MODEL,
    messages: [{ role: "user", content: prompt }],
    temperature: 0.7,
  });
  return parseModelJson<CourseClassDraft>(content, "classContent");
}

export async function generateExam(params: {
  courseTitle: string;
  courseCode: string;
  level: string;
  classes: Array<{
    position: number;
    title: string;
    summary: string;
    key_concepts: KeyConcept[];
    learning_objectives: string[];
  }>;
}): Promise<ExamQuestion[]> {
  const { courseTitle, courseCode, level, classes } = params;

  const classContext = classes
    .map(
      (c) =>
        `Class ${c.position + 1}: "${c.title}"\n  Summary: ${c.summary}\n  Objectives: ${(c.learning_objectives || []).join("; ")}\n  Key concepts: ${(c.key_concepts || []).map((k) => k.term).join(", ")}`,
    )
    .join("\n\n");

  const prompt = `You are creating a comprehensive exam for the course "${courseTitle}" (${courseCode}) at the ${level} level.

Course classes:
${classContext}

Generate an exam with 2-3 questions per class. Mix multiple choice and short answer questions.

Return ONLY valid JSON (no markdown fences) as an array:
[
  {
    "type": "multiple_choice",
    "question": "string — clear exam question",
    "options": ["A) ...", "B) ...", "C) ...", "D) ..."],
    "correctAnswer": "string — the full correct option text e.g. 'A) ...'",
    "explanation": "string — 1-2 sentence explanation of why this is correct",
    "classPosition": 0
  },
  {
    "type": "short_answer",
    "question": "string — open-ended question requiring 2-4 sentence answer",
    "correctAnswer": "string — model answer (2-4 sentences)",
    "explanation": "string — grading guidance",
    "classPosition": 0
  }
]

Rules:
- Generate 2-3 questions per class (total ${classes.length * 2}-${classes.length * 3} questions).
- At least 60% should be multiple_choice.
- Multiple choice must have exactly 4 options labeled A) through D).
- Questions should test comprehension, not just recall.
- classPosition must match the class position (0-indexed).
- Order questions by classPosition.
- All content must be academically accurate.`;

  const content = await createChatCompletionWithFallback({
    model: GENERATION_MODEL,
    messages: [{ role: "user", content: prompt }],
    temperature: 0.5,
  });

  let trimmed = content.trim();
  trimmed = trimmed.replace(/^```(?:json)?/i, "").replace(/```$/i, "").trim();

  const firstBracket = trimmed.indexOf("[");
  const lastBracket = trimmed.lastIndexOf("]");
  if (firstBracket !== -1 && lastBracket !== -1 && lastBracket > firstBracket) {
    trimmed = trimmed.slice(firstBracket, lastBracket + 1);
  }

  try {
    return JSON.parse(trimmed) as ExamQuestion[];
  } catch {
    throw new Error(`generateExam: invalid JSON array. Snippet: ${content.slice(0, 500)}`);
  }
}
