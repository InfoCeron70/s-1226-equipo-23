import { z } from "zod";

export const createProjectSchema = z.object({
  title: z.string().min(2, "Mínimo 2 caracteres").max(80).trim(),
  description: z.string().max(300).optional(),
  code: z.string().min(1, "El código no puede estar vacío").max(15000),
  bpm: z.coerce.number().int().min(40).max(240).default(120),
  isPublic: z.boolean().default(false),
});

export const updateProjectSchema = createProjectSchema.partial();

export const toggleVisibilitySchema = z.object({
  isPublic: z.boolean(),
});

export const createCommentSchema = z.object({
  content: z.string().min(2, "Escribe un comentario").max(600).trim(),
});
