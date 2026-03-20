-- Enable UUID extension
create extension if not exists "pgcrypto";

-- Courses table
create table if not exists courses (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null,
  created_by uuid not null,
  class_name text not null,
  level text not null,
  title text,
  description text,
  status text not null default 'draft', -- draft | generating | ready | error
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Course classes table
create table if not exists course_classes (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references courses(id) on delete cascade,
  position int not null,
  title text not null,
  summary text not null,
  exercises jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- NOTE: revisions + voiceover/audio/video will be added later.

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

create trigger course_classes_updated_at before update on course_classes
  for each row execute procedure update_updated_at();

-- Storage bucket (run manually in Supabase dashboard or via CLI)
-- insert into storage.buckets (id, name, public) values ('course-audio', 'course-audio', true);
