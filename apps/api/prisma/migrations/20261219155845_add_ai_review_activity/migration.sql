/*
  Warnings:

  - A unique constraint covering the columns `[ticketId,type]` on the table `ai_jobs` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterEnum
ALTER TYPE "ActivityAction" ADD VALUE 'AI_SUGGESTION_REVIEWED';

-- DropIndex
DROP INDEX "ai_jobs_one_active_reply_draft";

-- CreateIndex
CREATE UNIQUE INDEX "ai_jobs_one_active_reply_draft" ON "ai_jobs"("ticketId", "type") WHERE (type = 'REPLY_DRAFT' AND status IN ('QUEUED', 'RUNNING'));
