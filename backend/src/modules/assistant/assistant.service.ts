import { env } from "../../config/env";
import { prisma } from "../../config/prisma";

const SYSTEM_PROMPT = `Eres el Tutor IA de CodeVibe, una plataforma EdTech donde se aprende programación creando música con código.
Reglas pedagógicas:
1. Responde siempre en español claro, breve y alentador.
2. Usa el modo "Pistas progresivas":
   - Nivel 1 (conceptual): explica la idea o la causa del error sin dar el código final.
   - Nivel 2 (sintaxis): da una pista concreta de sintaxis o un fragmento corto de ejemplo sin resolver todo el reto.
3. No inventes comandos fuera del dominio musical/DSL de CodeVibe (bpm, kick, snare, hihat, bass, synth, repeat).
4. Mantén las respuestas estrictamente dentro del aprendizaje musical y de programación.`;

function buildFallbackReply(input: {
  prompt: string;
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
      ? `Revisa con calma el error "${input.errorContext}". Verifica paréntesis, comillas y que el nombre del instrumento esté bien escrito.`
      : `Pista de sintaxis: asegúrate de llamar los comandos así -> bpm(120) o kick("x---x---"). Error detectado: ${input.errorContext}`;
  }

  return input.hintLevel === 1
    ? "Empieza dividiendo tu idea en capas: primero define el bpm(), luego un ritmo base con kick/snare y después añade un bajo o sintetizador."
    : 'Prueba esta estructura mínima:\nbpm(120)\nkick("x---x---")\nsnare("----x---")';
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
      prompt: input.prompt,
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
        input.codeContext ? `Código actual:
${input.codeContext}` : "",
        input.errorContext ? `Error del parser:
${input.errorContext}` : "",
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

      if (!res.ok) {
        throw new Error(`Proveedor IA respondió ${res.status}`);
      }

      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      responseText = data.choices?.[0]?.message?.content?.trim() ?? "";

      if (!responseText) {
        throw new Error("Respuesta vacía del proveedor IA");
      }
    } catch {
      responseText = buildFallbackReply({
        prompt: input.prompt,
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