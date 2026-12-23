import { z } from "zod";

export const createSampleSchema = z.object({
  name: z.string().min(2).max(80).trim(),
  slug: z.string().min(2).max(80).regex(/^[a-z0-9-]+$/),
  category: z.enum(["drums", "bass", "synth", "fx"]),
  audioUrl: z.string().url(),
  durationMs: z.coerce.number().int().positive().optional(),
  bpm: z.coerce.number().int().min(40).max(240).optional(),
  tags: z.array(z.string()).default([]),
});
