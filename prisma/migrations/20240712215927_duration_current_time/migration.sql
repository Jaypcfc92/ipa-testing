-- AlterTable
ALTER TABLE "Log" ADD COLUMN     "currentTime" DOUBLE PRECISION,
ADD COLUMN     "duration" DOUBLE PRECISION;

-- AlterTable
ALTER TABLE "TMP_LogInsert" ADD COLUMN     "currentTime" DOUBLE PRECISION,
ADD COLUMN     "duration" DOUBLE PRECISION;
