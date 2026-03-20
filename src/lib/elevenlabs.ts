const ELEVENLABS_API_URL = "https://api.elevenlabs.io/v1";
// A natural-sounding English voice (Adam)
const DEFAULT_VOICE_ID = "pNInz6obpgDQGcFmaJgB";

export async function synthesizeSpeech(text: string): Promise<Buffer> {
  const response = await fetch(
    `${ELEVENLABS_API_URL}/text-to-speech/${DEFAULT_VOICE_ID}`,
    {
      method: "POST",
      headers: {
        "xi-api-key": process.env.ELEVENLABS_API_KEY!,
        "Content-Type": "application/json",
        Accept: "audio/mpeg",
      },
      body: JSON.stringify({
        text,
        model_id: "eleven_turbo_v2",
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.75,
        },
      }),
    }
  );

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`ElevenLabs TTS failed: ${response.status} ${error}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

// Estimate duration from audio buffer (rough: ~160 words/min for TTS)
export function estimateDuration(script: string): number {
  const wordCount = script.trim().split(/\s+/).length;
  return Math.ceil((wordCount / 160) * 60);
}

// Convert word index to approximate timestamp in seconds
export function wordIndexToTimestamp(
  wordIndex: number,
  totalWords: number,
  durationSeconds: number
): number {
  if (totalWords === 0) return 0;
  return (wordIndex / totalWords) * durationSeconds;
}
