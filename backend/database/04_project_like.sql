-- Parche SQL opcional para agregar la tabla ProjectLike (toggle de me gusta)
CREATE TABLE IF NOT EXISTS "ProjectLike" (
  "id"        TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "userId"    TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "projectId" TEXT NOT NULL REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ProjectLike_userId_projectId_key" UNIQUE ("userId", "projectId")
);

CREATE INDEX IF NOT EXISTS "ProjectLike_projectId_idx" ON "ProjectLike"("projectId");
