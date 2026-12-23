-- =====================================================================
-- CodeVibe - Consulta rápida de verificación después de ejecutar schema + seed
-- =====================================================================

SELECT 'User' AS tabla, COUNT(*) AS registros FROM "User"
UNION ALL SELECT 'Project', COUNT(*) FROM "Project"
UNION ALL SELECT 'Sample', COUNT(*) FROM "Sample"
UNION ALL SELECT 'Tutorial', COUNT(*) FROM "Tutorial"
UNION ALL SELECT 'Badge', COUNT(*) FROM "Badge"
UNION ALL SELECT 'UserBadge', COUNT(*) FROM "UserBadge"
UNION ALL SELECT 'TutorialProgress', COUNT(*) FROM "TutorialProgress"
UNION ALL SELECT 'AssistantMessage', COUNT(*) FROM "AssistantMessage";

SELECT "username", "email", "role", "xp", "level" FROM "User" ORDER BY "role";
