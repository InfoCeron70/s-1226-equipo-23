import { z } from "zod";

export const askTutorSchema = z.object({
  prompt: z.string().min(2, "Escribe tu pregunta").max(1000).trim(),
  code: z.string().max(8000).optional(),
  codeContext: z.string().max(8000).optional(),
  errorContext: z.string().max(1500).optional(),
  tutorialId: z.string().uuid().optional(),
  hintLevel: z.coerce.number().int().min(1).max(2).default(1),
});

export const evaluateCodeSchema = z.object({
  code: z.string().min(1, "Envía el código a evaluar").max(15000),
  bpm: z.coerce.number().int().min(40).max(240).optional(),
});
