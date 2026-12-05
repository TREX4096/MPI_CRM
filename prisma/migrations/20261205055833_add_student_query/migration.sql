-- CreateTable
CREATE TABLE "StudentQuery" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "subjectOfferingId" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "response" TEXT,
    "respondedByUserId" TEXT,
    "respondedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StudentQuery_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "StudentQuery_subjectOfferingId_idx" ON "StudentQuery"("subjectOfferingId");

-- AddForeignKey
ALTER TABLE "StudentQuery" ADD CONSTRAINT "StudentQuery_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentQuery" ADD CONSTRAINT "StudentQuery_subjectOfferingId_fkey" FOREIGN KEY ("subjectOfferingId") REFERENCES "SubjectOffering"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentQuery" ADD CONSTRAINT "StudentQuery_respondedByUserId_fkey" FOREIGN KEY ("respondedByUserId") REFERENCES "UserProfile"("id") ON DELETE SET NULL ON UPDATE CASCADE;
