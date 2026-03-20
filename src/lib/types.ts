export interface Slide {
  position: number;
  title: string;
  bullets: string[];
  speakerNotes: string;
  imagePrompt?: string;
  layout: "title" | "bullets" | "bullets_image" | "summary";
}

export interface KeyConcept {
  term: string;
  definition: string;
}

export interface ExamQuestion {
  type: "multiple_choice" | "short_answer";
  question: string;
  options?: string[];
  correctAnswer: string;
  explanation: string;
  classPosition: number;
}

export interface CourseClass {
  id: string;
  course_id: string;
  position: number;
  title: string;
  scheduled_date: string;
  summary: string;
  lecture_notes: string;
  key_formulas: string[];
  learning_objectives: string[];
  key_concepts: KeyConcept[];
  slides: Slide[];
  script: string;
  exercises: string[];
  created_at: string;
  updated_at: string;
}

export interface Exam {
  id: string;
  course_id: string;
  questions: ExamQuestion[];
  created_at: string;
  updated_at: string;
}

export interface Course {
  id: string;
  institution_id: string;
  created_by: string;
  course_code: string;
  level: string;
  num_classes: number;
  title: string | null;
  description: string | null;
  status: "draft" | "schedule_review" | "generating" | "ready" | "error";
  created_at: string;
  updated_at: string;
  classes?: CourseClass[];
  exam?: Exam | null;
}
