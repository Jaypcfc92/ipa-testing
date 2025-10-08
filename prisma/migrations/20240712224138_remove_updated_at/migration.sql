/*
  Warnings:

  - You are about to drop the column `updatedAt` on the `Log` table. All the data in the column will be lost.
  - You are about to drop the column `updatedAt` on the `TMP_LogInsert` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Log" DROP COLUMN "updatedAt";

-- AlterTable
ALTER TABLE "TMP_LogInsert" DROP COLUMN "updatedAt";
