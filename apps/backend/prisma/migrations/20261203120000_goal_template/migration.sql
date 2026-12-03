-- CreateTable
CREATE TABLE "goal_template" (
    "id" TEXT NOT NULL,
    "trainerId" TEXT NOT NULL,
    "disciplineId" TEXT NOT NULL,
    "title" VARCHAR(100) NOT NULL,
    "content" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "goal_template_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "goal_template_trainerId_disciplineId_idx" ON "goal_template"("trainerId", "disciplineId");

-- AddForeignKey
ALTER TABLE "goal_template" ADD CONSTRAINT "goal_template_trainerId_fkey" FOREIGN KEY ("trainerId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "goal_template" ADD CONSTRAINT "goal_template_disciplineId_fkey" FOREIGN KEY ("disciplineId") REFERENCES "discipline"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
