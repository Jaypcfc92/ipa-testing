/*
  Warnings:

  - The primary key for the `TMP_LogInsert` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `id` on the `TMP_LogInsert` table. All the data in the column will be lost.
  - Added the required column `tmpId` to the `TMP_LogInsert` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "TMP_LogInsert" DROP CONSTRAINT "TMP_LogInsert_pkey",
DROP COLUMN "id",
ADD COLUMN     "tmpId" TEXT NOT NULL,
ADD CONSTRAINT "TMP_LogInsert_pkey" PRIMARY KEY ("tmpId");
