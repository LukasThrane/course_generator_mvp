/*
  Warnings:

  - You are about to drop the column `class_name` on the `courses` table. All the data in the column will be lost.
  - Added the required column `scheduled_date` to the `course_classes` table without a default value. This is not possible if the table is not empty.
  - Added the required column `course_code` to the `courses` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "course_classes" ADD COLUMN     "key_concepts" JSONB NOT NULL DEFAULT '[]',
ADD COLUMN     "key_formulas" JSONB NOT NULL DEFAULT '[]',
ADD COLUMN     "learning_objectives" JSONB NOT NULL DEFAULT '[]',
ADD COLUMN     "lecture_notes" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "scheduled_date" TEXT NOT NULL,
ADD COLUMN     "script" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "slides" JSONB NOT NULL DEFAULT '[]';

-- AlterTable
ALTER TABLE "courses" DROP COLUMN "class_name",
ADD COLUMN     "course_code" TEXT NOT NULL,
ADD COLUMN     "num_classes" INTEGER NOT NULL DEFAULT 10;

-- CreateTable
CREATE TABLE "exams" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "course_id" UUID NOT NULL,
    "questions" JSONB NOT NULL DEFAULT '[]',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "exams_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "exams_course_id_key" ON "exams"("course_id");

-- AddForeignKey
ALTER TABLE "exams" ADD CONSTRAINT "exams_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "courses"("id") ON DELETE CASCADE ON UPDATE CASCADE;
