import { PrismaClient, Role, BadgeCriteriaType } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding CodeVibe database (Strudel syntax + Sprint 3 Code Jams)...");

  const adminPassword = await bcrypt.hash("Admin1234!", 10);
  const demoPassword = await bcrypt.hash("CodeVibe1234!", 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@codevibe.dev" },
    update: {},
    create: {
      email: "admin@codevibe.dev",
      username: "admin_codevibe",
      passwordHash: adminPassword,
      role: Role.ADMIN,
      bio: "Administrador de CodeVibe",
      xp: 0,
      level: 1,
    },
  });

  const demoUser = await prisma.user.upsert({
    where: { email: "demo@codevibe.dev" },
    update: {},
    create: {
      email: "demo@codevibe.dev",
      username: "demo_creator",
      passwordHash: demoPassword,
      role: Role.USER,
      bio: "Explorando beats y código en CodeVibe con Strudel",
      xp: 50,
      level: 1,
    },
  });

  const samples = [
    {
      name: "Kick 808 Punch",
      slug: "kick-808-punch",
      category: "drums",
      audioUrl: "https://example.com/samples/kick-808.wav",
      durationMs: 420,
      bpm: 120,
      tags: ["bd", "kick", "808", "hiphop", "trap"],
    },
    {
      name: "Snare Crisp",
      slug: "snare-crisp",
      category: "drums",
      audioUrl: "https://example.com/samples/snare-crisp.wav",
      durationMs: 280,
      bpm: 120,
      tags: ["sd", "snare", "drums", "pop"],
    },
    {
      name: "Hi-Hat Closed",
      slug: "hihat-closed",
      category: "drums",
      audioUrl: "https://example.com/samples/hihat-closed.wav",
      durationMs: 120,
      bpm: 120,
      tags: ["hh", "hihat", "percussion"],
    },
    {
      name: "Sub Bass Warm",
      slug: "sub-bass-warm",
      category: "bass",
      audioUrl: "https://example.com/samples/sub-bass-warm.wav",
      durationMs: 900,
      bpm: 110,
      tags: ["bass", "sub", "electronic"],
    },
    {
      name: "Synth Pad Neon",
      slug: "synth-pad-neon",
      category: "synth",
      audioUrl: "https://example.com/samples/synth-pad-neon.wav",
      durationMs: 2400,
      bpm: 100,
      tags: ["synth", "pad", "ambient"],
    },
  ];

  for (const s of samples) {
    await prisma.sample.upsert({
      where: { slug: s.slug },
      update: s,
      create: s,
    });
  }

  // Sintaxis unificada al formato Strudel del editor frontend
  const tutorials = [
    {
      slug: "primer-beat-en-codigo",
      title: "Crea tu primer beat en código",
      description: "Aprende a disparar un bombo (bd) y una caja (sd) en capas usando stack().",
      difficulty: "beginner",
      category: "rhythm",
      order: 1,
      starterCode: 'stack(\n  sound("bd*4")\n)',
      instructions: "Agrega una capa de snare (sd) en los tiempos 2 y 4 dentro de stack().",
      expectedHints: [
        'En Strudel, stack() combina sonidos al mismo tiempo. Usa "~" para silencios.',
        'Prueba: stack(sound("bd*4"), sound("~ sd ~ sd"))',
      ],
      xpReward: 50,
    },
    {
      slug: "bucles-y-hihats",
      title: "Subdivisiones y Hi-Hats",
      description: "Usa multiplicadores en mini-notación para crear patrones rápidos de hi-hat.",
      difficulty: "beginner",
      category: "loops",
      order: 2,
      starterCode: 'stack(\n  sound("bd*4"),\n  sound("~ sd ~ sd")\n)',
      instructions: "Añade una línea de hi-hat (hh) repitiéndose 8 veces por ciclo.",
      expectedHints: [
        "El operador * repite un sonido dentro del mismo ciclo sin duplicar código.",
        'Agrega sound("hh*8") como tercera capa dentro de stack().',
      ],
      xpReward: 75,
    },
    {
      slug: "control-de-bpm",
      title: "Dominando el tempo (CPS / BPM)",
      description: "Ajusta la velocidad del ciclo para pasar de un vibe lo-fi a house energético.",
      difficulty: "beginner",
      category: "bpm",
      order: 3,
      starterCode: 'stack(\n  sound("bd ~ bd ~"),\n  sound("~ sd ~ sd")\n).cpm(90/4)',
      instructions: "Sube el tempo a un rango house (120-128 BPM) y agrega hi-hats.",
      expectedHints: [
        "Usa .cpm(bpm / 4) para controlar los ciclos por minuto desde BPM.",
        'Cambia .cpm(90/4) por .cpm(124/4) y añade sound("hh*8").',
      ],
      xpReward: 80,
    },
    {
      slug: "primera-melodia-synth",
      title: "Tu primera melodía con sintetizador",
      description: "Combina notas musicales en una escala sencilla sobre tu base rítmica.",
      difficulty: "intermediate",
      category: "melody",
      order: 4,
      starterCode: 'stack(\n  sound("bd*4"),\n  sound("~ sd ~ sd")\n)',
      instructions: "Agrega una secuencia melódica con note() usando al menos 4 notas.",
      expectedHints: [
        "Mantener las notas en Do menor (c4 eb4 g4 bb4) suena armónico de inmediato.",
        'Prueba: note("c4 eb4 g4 bb4").s("sawtooth")',
      ],
      xpReward: 100,
    },
  ];

  for (const t of tutorials) {
    await prisma.tutorial.upsert({
      where: { slug: t.slug },
      update: t,
      create: t,
    });
  }

  const badges = [
    {
      slug: "first-beat",
      name: "Primer Beat",
      description: "Completaste tu primer tutorial en CodeVibe.",
      icon: "music",
      xpBonus: 25,
      criteriaType: BadgeCriteriaType.TUTORIALS_COMPLETED,
      criteriaValue: 1,
    },
    {
      slug: "tutorial-explorer",
      name: "Aprendiz del Ritmo",
      description: "Completaste 3 tutoriales interactivos.",
      icon: "book-open",
      xpBonus: 50,
      criteriaType: BadgeCriteriaType.TUTORIALS_COMPLETED,
      criteriaValue: 3,
    },
    {
      slug: "first-project",
      name: "Primera Composición",
      description: "Guardaste tu primer proyecto musical.",
      icon: "disc",
      xpBonus: 30,
      criteriaType: BadgeCriteriaType.PROJECTS_CREATED,
      criteriaValue: 1,
    },
    {
      slug: "level-2-producer",
      name: "Productor Nivel 2",
      description: "Alcanzaste el nivel 2 acumulando experiencia.",
      icon: "award",
      xpBonus: 40,
      criteriaType: BadgeCriteriaType.LEVEL_REACHED,
      criteriaValue: 2,
    },
    {
      slug: "xp-250",
      name: "Racha Creativa",
      description: "Superaste los 250 puntos de XP.",
      icon: "zap",
      xpBonus: 50,
      criteriaType: BadgeCriteriaType.XP_REACHED,
      criteriaValue: 250,
    },
  ];

  for (const b of badges) {
    await prisma.badge.upsert({
      where: { slug: b.slug },
      update: b,
      create: b,
    });
  }

  let starterProject = await prisma.project.findFirst({
    where: { authorId: demoUser.id, title: "Neon Lo-Fi Starter" },
  });

  if (!starterProject) {
    starterProject = await prisma.project.create({
      data: {
        title: "Neon Lo-Fi Starter",
        description: "Beat base en Strudel para probar el estudio.",
        code: 'stack(\n  sound("bd ~ bd ~"),\n  sound("~ sd ~ sd"),\n  sound("hh*8")\n).cpm(92/4)',
        bpm: 92,
        isPublic: true,
        authorId: demoUser.id,
      },
    });
  } else {
    starterProject = await prisma.project.update({
      where: { id: starterProject.id },
      data: {
        description: "Beat base en Strudel para probar el estudio.",
        code: 'stack(\n  sound("bd ~ bd ~"),\n  sound("~ sd ~ sd"),\n  sound("hh*8")\n).cpm(92/4)',
      },
    });
  }

  // Code Jam semanal inicial (Sprint 3)
  const now = new Date();
  const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const jam = await prisma.codeJam.upsert({
    where: { slug: "jam-neon-nights" },
    update: {},
    create: {
      slug: "jam-neon-nights",
      title: "Code Jam #1: Neon Nights",
      theme: "Lo-Fi / Synthwave Nocturno",
      description: "Parte de la plantilla base y agrega una melodía o variación rítmica que suene a noche de ciudad.",
      templateCode: 'stack(\n  sound("bd ~ [bd bd] ~"),\n  sound("~ sd ~ sd"),\n  sound("hh*8")\n).cpm(105/4)',
      xpReward: 120,
      startsAt: now,
      endsAt: nextWeek,
      isActive: true,
    },
  });

  // Comentario demo inicial
  const existingComments = await prisma.comment.count({ where: { projectId: starterProject.id } });
  if (existingComments === 0) {
    await prisma.comment.create({
      data: {
        content: "¡Excelente base lo-fi para arrancar! Prueba agregarle un bajo suave con note().",
        authorId: admin.id,
        projectId: starterProject.id,
      },
    });
  }

  console.log(`Seed completo. Admin: ${admin.email} | Demo: ${demoUser.email} | Jam: ${jam.slug}`);
}

main()
  .catch((e) => {
    console.error("Error en seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
