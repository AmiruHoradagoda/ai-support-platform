/*
  Warnings:

  - A unique constraint covering the columns `[ticketId,type]` on the table `ai_jobs` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[aiSuggestionId]` on the table `messages` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "ai_jobs_one_active_reply_draft";

-- AlterTable
ALTER TABLE "messages" ADD COLUMN     "aiSuggestionId" UUID;

-- CreateIndex
CREATE UNIQUE INDEX "ai_jobs_one_active_reply_draft" ON "ai_jobs"("ticketId", "type") WHERE (type = 'REPLY_DRAFT' AND status IN ('QUEUED', 'RUNNING'));

-- CreateIndex
CREATE UNIQUE INDEX "messages_aiSuggestionId_key" ON "messages"("aiSuggestionId");

-- AddForeignKey
ALTER TABLE "messages" ADD CONSTRAINT "messages_aiSuggestionId_fkey" FOREIGN KEY ("aiSuggestionId") REFERENCES "ai_suggestions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
