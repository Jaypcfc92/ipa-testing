/*
  Warnings:

  - Added the required column `id` to the `TMP_LogInsert` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "TMP_LogInsert" ADD COLUMN     "id" TEXT NOT NULL;
