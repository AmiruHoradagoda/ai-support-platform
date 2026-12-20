/*
  Warnings:

  - A unique constraint covering the columns `[ticketId]` on the table `ai_jobs` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "ai_jobs_one_triage_per_ticket" ON "ai_jobs"("ticketId") WHERE ("type" = 'TRIAGE');
