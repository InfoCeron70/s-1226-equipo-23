import { z } from "zod";

export const createCodeJamSchema = z.object({
  slug: z.string().min(3).max(80).regex(/^[a-z0-9-]+$/),
  title: z.string().min(3).max(120).trim(),
  theme: z.string().min(2).max(80).trim(),
  description: z.string().min(5).max(500).trim(),
  templateCode: z.string().min(1).max(15000),
  xpReward: z.coerce.number().int().min(10).max(500).default(120),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
});

export const submitCodeJamSchema = z.object({
  projectId: z.string().uuid(),
  note: z.string().max(300).optional(),
});
