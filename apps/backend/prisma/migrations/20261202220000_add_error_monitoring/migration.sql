-- CreateEnum
CREATE TYPE "error_source" AS ENUM ('BACKEND', 'FRONTEND');

-- CreateTable
CREATE TABLE "error_log" (
    "id" TEXT NOT NULL,
    "source" "error_source" NOT NULL,
    "fingerprint" VARCHAR(64) NOT NULL,
    "statusCode" INTEGER,
    "method" VARCHAR(16),
    "path" VARCHAR(512) NOT NULL,
    "message" TEXT NOT NULL,
    "stack" TEXT,
    "userId" VARCHAR(128),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "error_log_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "error_alert_state" (
    "fingerprint" VARCHAR(64) NOT NULL,
    "lastAlertedAt" TIMESTAMP(3) NOT NULL,
    "occurrenceCount" INTEGER NOT NULL DEFAULT 1,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "error_alert_state_pkey" PRIMARY KEY ("fingerprint")
);

-- CreateIndex
CREATE INDEX "error_log_createdAt_idx" ON "error_log"("createdAt");

-- CreateIndex
CREATE INDEX "error_log_fingerprint_createdAt_idx" ON "error_log"("fingerprint", "createdAt");
