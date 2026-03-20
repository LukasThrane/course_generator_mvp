import OpenAI from "openai";

// OpenRouter is OpenAI-compatible, just swap baseURL
export const openrouter = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENROUTER_API_KEY!,
  defaultHeaders: {
    "HTTP-Referer": "https://teachme.io",
    "X-Title": "TeachMe Course Generator",
  },
});

export const GENERATION_MODEL = "anthropic/claude-3.5-sonnet";

export interface CourseOutline {
  title: string;
  description: string;
  slides: SlideOutline[];
}

export interface SlideOutline {
  position: number;
  title: string;
  script: string;
  cues: Cue[];
}

export interface Cue {
  type: "bullet" | "image";
  // at_word: index into script words where this cue fires
  at_word: number;
  content: string; // bullet text or image search query
}

export async function generateCourseOutline(
  subjectCode: string
): Promise<CourseOutline> {
  const prompt = `You are an expert curriculum designer creating an e-learning course.

Generate a complete course outline for the subject: "${subjectCode}"

Return ONLY valid JSON matching this exact schema (no markdown, no explanation):
{
  "title": "string — full course title",
  "description": "string — 1-2 sentence course description",
  "slides": [
    {
      "position": 0,
      "title": "string — slide title",
      "script": "string — full voiceover script for this slide (60-120 words, natural spoken language)",
      "cues": [
        {
          "type": "bullet",
          "at_word": 0,
          "content": "short bullet point text"
        },
        {
          "type": "image",
          "at_word": 20,
          "content": "image search query describing illustration"
        }
      ]
    }
  ]
}

Rules:
- Generate exactly 5 slides
- Each slide script should be 60-120 words of natural spoken English
- Include 2-4 bullet cues per slide (timed to appear as the narrator mentions that concept)
- Include 1-2 image cues per slide
- at_word is the word index in the script where the cue should appear (0-based)
- For subject GEOG101 focus on "Plate Tectonics & Earth's Crust"`;

  const response = await openrouter.chat.completions.create({
    model: GENERATION_MODEL,
    messages: [{ role: "user", content: prompt }],
    temperature: 0.7,
  });

  const content = response.choices[0].message.content ?? "";
  return JSON.parse(content) as CourseOutline;
}
