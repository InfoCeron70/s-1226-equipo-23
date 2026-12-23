import { PrismaClient, Role, BadgeCriteriaType } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding CodeVibe database...");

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
      bio: "Explorando beats y código en CodeVibe",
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
      tags: ["kick", "808", "hiphop", "trap"],
    },
    {
      name: "Snare Crisp",
      slug: "snare-crisp",
      category: "drums",
      audioUrl: "https://example.com/samples/snare-crisp.wav",
      durationMs: 280,
      bpm: 120,
      tags: ["snare", "drums", "pop"],
    },
    {
      name: "Hi-Hat Closed",
      slug: "hihat-closed",
      category: "drums",
      audioUrl: "https://example.com/samples/hihat-closed.wav",
      durationMs: 120,
      bpm: 120,
      tags: ["hihat", "percussion"],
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

  const tutorials = [
    {
      slug: "primer-beat-en-codigo",
      title: "Crea tu primer beat en código",
      description: "Aprende a disparar un kick y un snare básicos sincronizados con el BPM.",
      difficulty: "beginner",
      category: "rhythm",
      order: 1,
      starterCode: `bpm(120)
// Escribe un patrón usando kick y snare
kick("x---x---")`,
      instructions: "Agrega una línea de snare en los tiempos 2 y 4 para completar el pulso básico.",
      expectedHints: [
        "Piensa en qué tiempos cae la caja (snare) en un compás de 4/4.",
        'Prueba agregando: snare("----x-------x---") debajo del kick.',
      ],
      xpReward: 50,
    },
    {
      slug: "bucles-y-hihats",
      title: "Bucles y Hi-Hats",
      description: "Usa repetición para crear patrones constantes de hi-hat sin copiar líneas.",
      difficulty: "beginner",
      category: "loops",
      order: 2,
      starterCode: `bpm(118)
kick("x---x---")
snare("----x---")`,
      instructions: "Añade un bucle o secuencia repetitiva para el hi-hat en cada tiempo.",
      expectedHints: [
        "Un patrón repetitivo le da movimiento constante al beat.",
        'Puedes usar repeat(4, () => hihat("x-x-")) o una cadena con corcheas.',
      ],
      xpReward: 75,
    },
    {
      slug: "control-de-bpm",
      title: "Dominando el tempo (BPM)",
      description: "Experimenta cambiando el BPM para pasar de lo-fi lento a house energético.",
      difficulty: "beginner",
      category: "bpm",
      order: 3,
      starterCode: `bpm(90)
kick("x---x---")
snare("----x---")`,
      instructions: "Ajusta el BPM a un rango house (120–128) y combina al menos un bajo.",
      expectedHints: [
        "El género house suele moverse alrededor de 124 BPM.",
        'Actualiza la primera línea a bpm(124) y añade bass("C2---G2-").',
      ],
      xpReward: 80,
    },
    {
      slug: "primera-melodia-synth",
      title: "Tu primera melodía con sintetizador",
      description: "Combina notas en una escala sencilla sobre tu ritmo base.",
      difficulty: "intermediate",
      category: "melody",
      order: 4,
      starterCode: `bpm(110)
kick("x---x---")
snare("----x---")`,
      instructions: "Agrega una secuencia de sintetizador con al menos 4 notas.",
      expectedHints: [
        "Mantener las notas dentro de una misma escala (ej. Do menor) suena armónico.",
        'Prueba: synth("C4 Eb4 G4 Bb4")',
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

  const existingProjects = await prisma.project.count({ where: { authorId: demoUser.id } });
  if (existingProjects === 0) {
    await prisma.project.create({
      data: {
        title: "Neon Lo-Fi Starter",
        description: "Beat base de ejemplo para probar el estudio.",
        code: `bpm(92)
kick("x---x---")
snare("----x---")
hihat("x-x-x-x-")`,
        bpm: 92,
        isPublic: true,
        authorId: demoUser.id,
      },
    });
  }

  console.log(`Seed completado. Admin: ${admin.email} | Demo: ${demoUser.email}`);
}

main()
  .catch((e) => {
    console.error("Error en seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });