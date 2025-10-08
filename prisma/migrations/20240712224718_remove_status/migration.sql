/*
  Warnings:

  - You are about to drop the column `status` on the `Log` table. All the data in the column will be lost.
  - You are about to drop the column `status` on the `TMP_LogInsert` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Log" DROP COLUMN "status";

-- AlterTable
ALTER TABLE "TMP_LogInsert" DROP COLUMN "status";
