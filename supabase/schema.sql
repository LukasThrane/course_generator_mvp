-- Enable UUID extension
create extension if not exists "pgcrypto";

-- Courses table
create table if not exists courses (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null,
  created_by uuid not null,
  subject_code text not null,
  title text,
  description text,
  status text not null default 'draft', -- draft | generating | ready | error
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Slides table
create table if not exists slides (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references courses(id) on delete cascade,
  position int not null,
  title text not null,
  script text not null,          -- voiceover manuscript
  audio_url text,                -- Supabase Storage URL
  duration_seconds float,        -- derived from TTS
  cues jsonb not null default '[]'::jsonb,
  -- cue shape: { type: "bullet"|"image", ts: number, content: string }
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Slide revisions (for edit-mode history)
create table if not exists slide_revisions (
  id uuid primary key default gen_random_uuid(),
  slide_id uuid not null references slides(id) on delete cascade,
  script text not null,
  cues jsonb not null default '[]'::jsonb,
  revised_by uuid not null,
  created_at timestamptz not null default now()
);

-- Auto-update updated_at
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger courses_updated_at before update on courses
  for each row execute procedure update_updated_at();

create trigger slides_updated_at before update on slides
  for each row execute procedure update_updated_at();

-- Storage bucket (run manually in Supabase dashboard or via CLI)
-- insert into storage.buckets (id, name, public) values ('course-audio', 'course-audio', true);
