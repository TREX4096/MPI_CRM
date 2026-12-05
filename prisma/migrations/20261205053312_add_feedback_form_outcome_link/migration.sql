-- AlterTable
ALTER TABLE "FeedbackForm" ADD COLUMN     "programmeOutcomeId" TEXT,
ADD COLUMN     "programmeSpecificOutcomeId" TEXT;

-- AddForeignKey
ALTER TABLE "FeedbackForm" ADD CONSTRAINT "FeedbackForm_programmeOutcomeId_fkey" FOREIGN KEY ("programmeOutcomeId") REFERENCES "ProgrammeOutcome"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FeedbackForm" ADD CONSTRAINT "FeedbackForm_programmeSpecificOutcomeId_fkey" FOREIGN KEY ("programmeSpecificOutcomeId") REFERENCES "ProgrammeSpecificOutcome"("id") ON DELETE SET NULL ON UPDATE CASCADE;
