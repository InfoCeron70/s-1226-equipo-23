-- =====================================================================
-- CodeVibe - Esquema PostgreSQL (compatible 100% con prisma/schema.prisma)
-- Alcance: Sprint 1 (Semana 2) + Sprint 2 (Semana 2-3)
-- Compatible con Render PostgreSQL y Supabase SQL Editor
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Enums (idempotentes)
DO $$ BEGIN
  CREATE TYPE "Role" AS ENUM ('GUEST', 'USER', 'ADMIN');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "ProgressStatus" AS ENUM ('IN_PROGRESS', 'COMPLETED');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "BadgeCriteriaType" AS ENUM (
    'TUTORIALS_COMPLETED',
    'PROJECTS_CREATED',
    'XP_REACHED',
    'LEVEL_REACHED'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- Tabla de usuarios (alineada con PR #8: role = GUEST | USER | ADMIN)
CREATE TABLE IF NOT EXISTS "User" (
  "id"           TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "email"        TEXT NOT NULL UNIQUE,
  "username"     TEXT NOT NULL UNIQUE,
  "passwordHash" TEXT NOT NULL,
  "role"         "Role" NOT NULL DEFAULT 'USER',
  "avatarUrl"    TEXT,
  "bio"          TEXT,
  "xp"           INTEGER NOT NULL DEFAULT 0,
  "level"        INTEGER NOT NULL DEFAULT 1,
  "createdAt"    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "User_role_idx" ON "User"("role");
CREATE INDEX IF NOT EXISTS "User_xp_idx" ON "User"("xp");

-- Tabla de proyectos musicales (alineada con PR #8: authorId)
CREATE TABLE IF NOT EXISTS "Project" (
  "id"          TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "title"       TEXT NOT NULL,
  "description" TEXT,
  "code"        TEXT NOT NULL,
  "bpm"         INTEGER NOT NULL DEFAULT 120,
  "isPublic"    BOOLEAN NOT NULL DEFAULT false,
  "authorId"    TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "createdAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "Project_authorId_idx" ON "Project"("authorId");
CREATE INDEX IF NOT EXISTS "Project_isPublic_createdAt_idx" ON "Project"("isPublic", "createdAt");

-- Catálogo de samples
CREATE TABLE IF NOT EXISTS "Sample" (
  "id"         TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "name"       TEXT NOT NULL,
  "slug"       TEXT NOT NULL UNIQUE,
  "category"   TEXT NOT NULL,
  "audioUrl"   TEXT NOT NULL,
  "durationMs" INTEGER,
  "bpm"        INTEGER,
  "tags"       TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "isActive"   BOOLEAN NOT NULL DEFAULT true,
  "createdAt"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "Sample_category_idx" ON "Sample"("category");
CREATE INDEX IF NOT EXISTS "Sample_isActive_idx" ON "Sample"("isActive");

-- Tutoriales interactivos
CREATE TABLE IF NOT EXISTS "Tutorial" (
  "id"            TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "slug"          TEXT NOT NULL UNIQUE,
  "title"         TEXT NOT NULL,
  "description"   TEXT NOT NULL,
  "difficulty"    TEXT NOT NULL,
  "category"      TEXT NOT NULL,
  "order"         INTEGER NOT NULL,
  "starterCode"   TEXT NOT NULL,
  "instructions"  TEXT NOT NULL,
  "expectedHints" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "xpReward"      INTEGER NOT NULL DEFAULT 50,
  "isPublished"   BOOLEAN NOT NULL DEFAULT true,
  "createdAt"     TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"     TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "Tutorial_order_idx" ON "Tutorial"("order");
CREATE INDEX IF NOT EXISTS "Tutorial_isPublished_idx" ON "Tutorial"("isPublished");

-- Progreso de tutoriales por usuario
CREATE TABLE IF NOT EXISTS "TutorialProgress" (
  "id"            TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "userId"        TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "tutorialId"    TEXT NOT NULL REFERENCES "Tutorial"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "status"        "ProgressStatus" NOT NULL DEFAULT 'IN_PROGRESS',
  "submittedCode" TEXT,
  "attempts"      INTEGER NOT NULL DEFAULT 1,
  "completedAt"   TIMESTAMP(3),
  "updatedAt"     TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "TutorialProgress_userId_tutorialId_key" UNIQUE ("userId", "tutorialId")
);

CREATE INDEX IF NOT EXISTS "TutorialProgress_userId_status_idx" ON "TutorialProgress"("userId", "status");

-- Medallas / Badges
CREATE TABLE IF NOT EXISTS "Badge" (
  "id"            TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "slug"          TEXT NOT NULL UNIQUE,
  "name"          TEXT NOT NULL,
  "description"   TEXT NOT NULL,
  "icon"          TEXT NOT NULL,
  "xpBonus"       INTEGER NOT NULL DEFAULT 25,
  "criteriaType"  "BadgeCriteriaType" NOT NULL,
  "criteriaValue" INTEGER NOT NULL,
  "createdAt"     TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Medallas desbloqueadas por usuario
CREATE TABLE IF NOT EXISTS "UserBadge" (
  "id"         TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "userId"     TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "badgeId"    TEXT NOT NULL REFERENCES "Badge"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "unlockedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "UserBadge_userId_badgeId_key" UNIQUE ("userId", "badgeId")
);

CREATE INDEX IF NOT EXISTS "UserBadge_userId_idx" ON "UserBadge"("userId");

-- Historial del Tutor IA
CREATE TABLE IF NOT EXISTS "AssistantMessage" (
  "id"           TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "userId"       TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "tutorialId"   TEXT REFERENCES "Tutorial"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  "hintLevel"    INTEGER NOT NULL DEFAULT 1,
  "codeContext"  TEXT,
  "errorContext" TEXT,
  "prompt"       TEXT NOT NULL,
  "response"     TEXT NOT NULL,
  "usedFallback" BOOLEAN NOT NULL DEFAULT false,
  "createdAt"    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "AssistantMessage_userId_createdAt_idx" ON "AssistantMessage"("userId", "createdAt");
