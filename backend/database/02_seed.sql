-- =====================================================================
-- CodeVibe - Datos semilla iniciales (idempotente)
-- Ejecutar después de 01_schema.sql
-- Requiere extensión pgcrypto (incluida en 01_schema.sql)
--
-- Usuarios de prueba:
--   Admin: admin@codevibe.dev / Admin1234!
--   User:  demo@codevibe.dev  / CodeVibe1234!
-- =====================================================================

-- Usuarios iniciales (bcrypt via pgcrypto, compatible con bcryptjs en Node.js)
INSERT INTO "User" ("email", "username", "passwordHash", "role", "bio", "xp", "level")
VALUES
  (
    'admin@codevibe.dev',
    'admin_codevibe',
    crypt('Admin1234!', gen_salt('bf', 10)),
    'ADMIN',
    'Administrador de CodeVibe',
    0,
    1
  ),
  (
    'demo@codevibe.dev',
    'demo_creator',
    crypt('CodeVibe1234!', gen_salt('bf', 10)),
    'USER',
    'Explorando beats y código en CodeVibe',
    50,
    1
  )
ON CONFLICT ("email") DO NOTHING;

-- Catálogo inicial de samples
INSERT INTO "Sample" ("name", "slug", "category", "audioUrl", "durationMs", "bpm", "tags")
VALUES
  ('Kick 808 Punch', 'kick-808-punch', 'drums', 'https://example.com/samples/kick-808.wav', 420, 120, ARRAY['kick','808','hiphop','trap']),
  ('Snare Crisp', 'snare-crisp', 'drums', 'https://example.com/samples/snare-crisp.wav', 280, 120, ARRAY['snare','drums','pop']),
  ('Hi-Hat Closed', 'hihat-closed', 'drums', 'https://example.com/samples/hihat-closed.wav', 120, 120, ARRAY['hihat','percussion']),
  ('Sub Bass Warm', 'sub-bass-warm', 'bass', 'https://example.com/samples/sub-bass-warm.wav', 900, 110, ARRAY['bass','sub','electronic']),
  ('Synth Pad Neon', 'synth-pad-neon', 'synth', 'https://example.com/samples/synth-pad-neon.wav', 2400, 100, ARRAY['synth','pad','ambient'])
ON CONFLICT ("slug") DO UPDATE SET
  "name" = EXCLUDED."name",
  "category" = EXCLUDED."category",
  "audioUrl" = EXCLUDED."audioUrl",
  "durationMs" = EXCLUDED."durationMs",
  "bpm" = EXCLUDED."bpm",
  "tags" = EXCLUDED."tags";

-- Tutoriales interactivos
INSERT INTO "Tutorial" ("slug", "title", "description", "difficulty", "category", "order", "starterCode", "instructions", "expectedHints", "xpReward")
VALUES
  (
    'primer-beat-en-codigo',
    'Crea tu primer beat en código',
    'Aprende a disparar un kick y un snare básicos sincronizados con el BPM.',
    'beginner',
    'rhythm',
    1,
    E'bpm(120)\n// Escribe un patrón usando kick y snare\nkick("x---x---")',
    'Agrega una línea de snare en los tiempos 2 y 4 para completar el pulso básico.',
    ARRAY[
      'Piensa en qué tiempos cae la caja (snare) en un compás de 4/4.',
      'Prueba agregando: snare("----x-------x---") debajo del kick.'
    ],
    50
  ),
  (
    'bucles-y-hihats',
    'Bucles y Hi-Hats',
    'Usa repetición para crear patrones constantes de hi-hat sin copiar líneas.',
    'beginner',
    'loops',
    2,
    E'bpm(118)\nkick("x---x---")\nsnare("----x---")',
    'Añade un bucle o secuencia repetitiva para el hi-hat en cada tiempo.',
    ARRAY[
      'Un patrón repetitivo le da movimiento constante al beat.',
      'Puedes usar repeat(4, () => hihat("x-x-")) o una cadena con corcheas.'
    ],
    75
  ),
  (
    'control-de-bpm',
    'Dominando el tempo (BPM)',
    'Experimenta cambiando el BPM para pasar de lo-fi lento a house energético.',
    'beginner',
    'bpm',
    3,
    E'bpm(90)\nkick("x---x---")\nsnare("----x---")',
    'Ajusta el BPM a un rango house (120–128) y combina al menos un bajo.',
    ARRAY[
      'El género house suele moverse alrededor de 124 BPM.',
      'Actualiza la primera línea a bpm(124) y añade bass("C2---G2-").'
    ],
    80
  ),
  (
    'primera-melodia-synth',
    'Tu primera melodía con sintetizador',
    'Combina notas en una escala sencilla sobre tu ritmo base.',
    'intermediate',
    'melody',
    4,
    E'bpm(110)\nkick("x---x---")\nsnare("----x---")',
    'Agrega una secuencia de sintetizador con al menos 4 notas.',
    ARRAY[
      'Mantener las notas dentro de una misma escala (ej. Do menor) suena armónico.',
      'Prueba: synth("C4 Eb4 G4 Bb4")'
    ],
    100
  )
ON CONFLICT ("slug") DO UPDATE SET
  "title" = EXCLUDED."title",
  "description" = EXCLUDED."description",
  "difficulty" = EXCLUDED."difficulty",
  "category" = EXCLUDED."category",
  "order" = EXCLUDED."order",
  "starterCode" = EXCLUDED."starterCode",
  "instructions" = EXCLUDED."instructions",
  "expectedHints" = EXCLUDED."expectedHints",
  "xpReward" = EXCLUDED."xpReward";

-- Medallas / Badges
INSERT INTO "Badge" ("slug", "name", "description", "icon", "xpBonus", "criteriaType", "criteriaValue")
VALUES
  ('first-beat', 'Primer Beat', 'Completaste tu primer tutorial en CodeVibe.', 'music', 25, 'TUTORIALS_COMPLETED', 1),
  ('tutorial-explorer', 'Aprendiz del Ritmo', 'Completaste 3 tutoriales interactivos.', 'book-open', 50, 'TUTORIALS_COMPLETED', 3),
  ('first-project', 'Primera Composición', 'Guardaste tu primer proyecto musical.', 'disc', 30, 'PROJECTS_CREATED', 1),
  ('level-2-producer', 'Productor Nivel 2', 'Alcanzaste el nivel 2 acumulando experiencia.', 'award', 40, 'LEVEL_REACHED', 2),
  ('xp-250', 'Racha Creativa', 'Superaste los 250 puntos de XP.', 'zap', 50, 'XP_REACHED', 250)
ON CONFLICT ("slug") DO UPDATE SET
  "name" = EXCLUDED."name",
  "description" = EXCLUDED."description",
  "icon" = EXCLUDED."icon",
  "xpBonus" = EXCLUDED."xpBonus",
  "criteriaType" = EXCLUDED."criteriaType",
  "criteriaValue" = EXCLUDED."criteriaValue";

-- Proyecto público de ejemplo del usuario demo
INSERT INTO "Project" ("title", "description", "code", "bpm", "isPublic", "authorId")
SELECT
  'Neon Lo-Fi Starter',
  'Beat base de ejemplo para probar el estudio.',
  E'bpm(92)\nkick("x---x---")\nsnare("----x---")\nhihat("x-x-x-x-")',
  92,
  true,
  u."id"
FROM "User" u
WHERE u."email" = 'demo@codevibe.dev'
  AND NOT EXISTS (
    SELECT 1 FROM "Project" p WHERE p."authorId" = u."id" AND p."title" = 'Neon Lo-Fi Starter'
  );
