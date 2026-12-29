-- CreateTable
CREATE TABLE "Comment" (
    "id" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Comment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CodeJam" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "theme" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "templateCode" TEXT NOT NULL,
    "xpReward" INTEGER NOT NULL DEFAULT 120,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CodeJam_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CodeJamSubmission" (
    "id" TEXT NOT NULL,
    "codeJamId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CodeJamSubmission_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Comment_projectId_createdAt_idx" ON "Comment"("projectId", "createdAt");

-- CreateIndex
CREATE INDEX "Comment_authorId_idx" ON "Comment"("authorId");

-- CreateIndex
CREATE UNIQUE INDEX "CodeJam_slug_key" ON "CodeJam"("slug");

-- CreateIndex
CREATE INDEX "CodeJam_isActive_endsAt_idx" ON "CodeJam"("isActive", "endsAt");

-- CreateIndex
CREATE INDEX "CodeJamSubmission_codeJamId_createdAt_idx" ON "CodeJamSubmission"("codeJamId", "createdAt");

-- CreateIndex
CREATE INDEX "CodeJamSubmission_projectId_idx" ON "CodeJamSubmission"("projectId");

-- CreateIndex
CREATE UNIQUE INDEX "CodeJamSubmission_codeJamId_userId_key" ON "CodeJamSubmission"("codeJamId", "userId");

-- AddForeignKey
ALTER TABLE "Comment" ADD CONSTRAINT "Comment_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Comment" ADD CONSTRAINT "Comment_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CodeJamSubmission" ADD CONSTRAINT "CodeJamSubmission_codeJamId_fkey" FOREIGN KEY ("codeJamId") REFERENCES "CodeJam"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CodeJamSubmission" ADD CONSTRAINT "CodeJamSubmission_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CodeJamSubmission" ADD CONSTRAINT "CodeJamSubmission_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
