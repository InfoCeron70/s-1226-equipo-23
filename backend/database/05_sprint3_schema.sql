-- =====================================================================
-- CodeVibe - Sprint 3: Comentarios y Code Jams semanales
-- Ejecutar después de 01_schema.sql y 04_project_like.sql
-- =====================================================================

CREATE TABLE IF NOT EXISTS "Comment" (
  "id"        TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "content"   TEXT NOT NULL,
  "authorId"  TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "projectId" TEXT NOT NULL REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "Comment_projectId_createdAt_idx" ON "Comment"("projectId", "createdAt");
CREATE INDEX IF NOT EXISTS "Comment_authorId_idx" ON "Comment"("authorId");

CREATE TABLE IF NOT EXISTS "CodeJam" (
  "id"           TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "slug"         TEXT NOT NULL UNIQUE,
  "title"        TEXT NOT NULL,
  "theme"        TEXT NOT NULL,
  "description"  TEXT NOT NULL,
  "templateCode" TEXT NOT NULL,
  "xpReward"     INTEGER NOT NULL DEFAULT 120,
  "startsAt"     TIMESTAMP(3) NOT NULL,
  "endsAt"       TIMESTAMP(3) NOT NULL,
  "isActive"     BOOLEAN NOT NULL DEFAULT true,
  "createdAt"    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "CodeJam_isActive_endsAt_idx" ON "CodeJam"("isActive", "endsAt");

CREATE TABLE IF NOT EXISTS "CodeJamSubmission" (
  "id"        TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "codeJamId" TEXT NOT NULL REFERENCES "CodeJam"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "projectId" TEXT NOT NULL REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "userId"    TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "note"      TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CodeJamSubmission_codeJamId_userId_key" UNIQUE ("codeJamId", "userId")
);

CREATE INDEX IF NOT EXISTS "CodeJamSubmission_codeJamId_createdAt_idx" ON "CodeJamSubmission"("codeJamId", "createdAt");
CREATE INDEX IF NOT EXISTS "CodeJamSubmission_projectId_idx" ON "CodeJamSubmission"("projectId");
