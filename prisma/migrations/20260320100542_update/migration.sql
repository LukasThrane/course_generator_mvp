/*
  Warnings:

  - You are about to drop the column `audio_url` on the `course_classes` table. All the data in the column will be lost.
  - You are about to drop the column `cues` on the `course_classes` table. All the data in the column will be lost.
  - You are about to drop the column `duration_seconds` on the `course_classes` table. All the data in the column will be lost.
  - You are about to drop the column `script` on the `course_classes` table. All the data in the column will be lost.
  - You are about to drop the `course_class_revisions` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "course_class_revisions" DROP CONSTRAINT "course_class_revisions_class_id_fkey";

-- AlterTable
ALTER TABLE "course_classes" DROP COLUMN "audio_url",
DROP COLUMN "cues",
DROP COLUMN "duration_seconds",
DROP COLUMN "script";

-- DropTable
DROP TABLE "course_class_revisions";
