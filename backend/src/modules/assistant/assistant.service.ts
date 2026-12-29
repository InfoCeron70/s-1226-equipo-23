import { env } from "../../config/env";
import { prisma } from "../../config/prisma";
import { HttpError } from "../../utils/httpError";
import { hasInappropriateLanguage } from "../../utils/moderation";

const SYSTEM_PROMPT = [
  "Eres el Tutor IA de CodeVibe, una plataforma EdTech donde se aprende programación creando música con Strudel.",
  "Reglas pedagógicas:",
  "1. Responde siempre en español claro, breve y alentador.",
  "2. Usa pistas progresivas: Nivel 1 (conceptual, sin código final) y Nivel 2 (pista de sintaxis corta).",
  '3. Usa únicamente sintaxis Strudel compatible con el editor: stack(), sound("bd*4"), sound("sd"), sound("hh*8"), note("c4 eb4 g4").s("sawtooth"), .cpm(bpm/4).',
  "4. Mantén las respuestas estrictamente dentro del dominio musical y educativo.",
].join("\n");

function buildFallbackReply(input: {
  errorContext?: string;
  hintLevel: number;
  expectedHints?: string[];
}) {
  if (input.expectedHints && input.expectedHints.length > 0) {
    const idx = Math.min(input.hintLevel - 1, input.expectedHints.length - 1);
    return `Pista (Nivel ${input.hintLevel}): ${input.expectedHints[idx]}`;
  }

  if (input.errorContext) {
    return input.hintLevel === 1
      ? `Revisa el error "${input.errorContext}". Verifica paréntesis, comillas y comas entre capas dentro de stack().`
      : `Pista de sintaxis: usa stack(sound("bd*4"), sound("~ sd ~ sd")). Error detectado: ${input.errorContext}`;
  }

  return input.hintLevel === 1
    ? "Empieza construyendo por capas con stack(): define primero el bombo (bd), luego la caja (sd) y después añade hi-hats (hh) o una melodía con note()."
    : 'Prueba esta base en Strudel:\nstack(\n  sound("bd*4"),\n  sound("~ sd ~ sd"),\n  sound("hh*8")\n)';
}

export async function askTutor(
  userId: string,
  input: {
    prompt: string;
    codeContext?: string;
    errorContext?: string;
    tutorialId?: string;
    hintLevel: number;
  }
) {
  if (hasInappropriateLanguage(input.prompt)) {
    throw new HttpError(400, "Por favor mantén un lenguaje respetuoso en las consultas al tutor.");
  }

  let tutorialInfo: { title: string; instructions: string; expectedHints: string[] } | null = null;
  if (input.tutorialId) {
    tutorialInfo = await prisma.tutorial.findUnique({
      where: { id: input.tutorialId },
      select: { title: true, instructions: true, expectedHints: true },
    });
  }

  let responseText = "";
  let usedFallback = false;

  if (!env.AI_API_KEY) {
    responseText = buildFallbackReply({
      errorContext: input.errorContext,
      hintLevel: input.hintLevel,
      expectedHints: tutorialInfo?.expectedHints,
    });
    usedFallback = true;
  } else {
    try {
      const userMessage = [
        `Nivel de pista solicitado: ${input.hintLevel}`,
        tutorialInfo ? `Tutorial actual: ${tutorialInfo.title} — ${tutorialInfo.instructions}` : "",
        input.codeContext ? `Código actual:\n${input.codeContext}` : "",
        input.errorContext ? `Error del parser:\n${input.errorContext}` : "",
        `Pregunta del usuario: ${input.prompt}`,
      ]
        .filter(Boolean)
        .join("\n\n");

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12000);

      const res = await fetch(env.AI_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${env.AI_API_KEY}`,
        },
        body: JSON.stringify({
          model: env.AI_MODEL,
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            { role: "user", content: userMessage },
          ],
          temperature: 0.5,
          max_tokens: 350,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeout);

      if (!res.ok) throw new Error(`Proveedor IA respondió ${res.status}`);

      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      responseText = data.choices?.[0]?.message?.content?.trim() ?? "";
      if (!responseText) throw new Error("Respuesta vacía del proveedor IA");
    } catch {
      responseText = buildFallbackReply({
        errorContext: input.errorContext,
        hintLevel: input.hintLevel,
        expectedHints: tutorialInfo?.expectedHints,
      });
      usedFallback = true;
    }
  }

  const saved = await prisma.assistantMessage.create({
    data: {
      userId,
      tutorialId: input.tutorialId,
      hintLevel: input.hintLevel,
      codeContext: input.codeContext,
      errorContext: input.errorContext,
      prompt: input.prompt,
      response: responseText,
      usedFallback,
    },
  });

  return {
    id: saved.id,
    hintLevel: saved.hintLevel,
    response: saved.response,
    usedFallback: saved.usedFallback,
    createdAt: saved.createdAt,
  };
}

export async function evaluateCreativity(code: string) {
  const hasStack = /stack\s*\(/i.test(code);
  const hasMultiplier = /\*\d+/.test(code);
  const hasNote = /note\s*\(/i.test(code);
  const hasTempo = /\.cpm\s*\(/i.test(code);
  const hasEffects = /\.(lpf|hpf|room|delay|gain)\s*\(/i.test(code);
  const linesCount = code.split("\n").filter((l) => l.trim().length > 0).length;

  let score = 40;
  const suggestions: string[] = [];

  if (hasStack) score += 15;
  else suggestions.push("Usa stack() para combinar varias capas rítmicas o melódicas al mismo tiempo.");

  if (hasMultiplier) score += 10;
  else suggestions.push('Prueba multiplicadores como sound("hh*8") para dar más groove sin repetir código.');

  if (hasNote) score += 15;
  else suggestions.push('Agrega una melodía o bajo con note("c4 eb4 g4") para enriquecer tu composición.');

  if (hasTempo) score += 10;
  else suggestions.push("Experimenta ajustando la velocidad con .cpm(120/4).");

  if (hasEffects) score += 10;
  else suggestions.push("Suma un efecto sutil como .room(0.4) o .lpf(800) para darle espacio al sonido.");

  score = Math.min(100, score);

  return {
    score,
    linesCount,
    featuresDetected: {
      hasStack,
      hasMultiplier,
      hasNote,
      hasTempo,
      hasEffects,
    },
    feedback:
      score >= 85
        ? "¡Gran trabajo! Tu composición combina múltiples capas y buena estructura en Strudel."
        : "Tu beat va muy bien; aplica una o dos sugerencias para subir su variedad y creatividad.",
    suggestions: suggestions.slice(0, 3),
  };
}
