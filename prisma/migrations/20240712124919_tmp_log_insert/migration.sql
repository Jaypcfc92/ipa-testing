-- CreateTable
CREATE TABLE "TMP_LogInsert" (
    "id" TEXT NOT NULL,
    "trxId" TEXT NOT NULL,
    "url" TEXT,
    "event" TEXT,
    "type" TEXT,
    "status" TEXT,
    "userId" TEXT,
    "createdAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3),

    CONSTRAINT "TMP_LogInsert_pkey" PRIMARY KEY ("id")
);
