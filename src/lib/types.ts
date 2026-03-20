export interface Cue {
  type: "bullet" | "image";
  ts: number; // seconds into slide audio
  content: string;
}

export interface Slide {
  id: string;
  course_id: string;
  position: number;
  title: string;
  script: string;
  audio_url: string | null;
  duration_seconds: number | null;
  cues: Cue[];
  created_at: string;
  updated_at: string;
}

export interface Course {
  id: string;
  institution_id: string;
  created_by: string;
  subject_code: string;
  title: string | null;
  description: string | null;
  status: "draft" | "generating" | "ready" | "error";
  created_at: string;
  updated_at: string;
  slides?: Slide[];
}
