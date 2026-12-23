import { z } from "zod";

export const updateProfileSchema = z.object({
  username: z
    .string()
    .min(3)
    .max(30)
    .regex(/^[a-zA-Z0-9_]+$/)
    .optional(),
  bio: z.string().max(240).optional(),
  avatarUrl: z.string().url().optional().nullable(),
});

export const updateRoleSchema = z.object({
  role: z.enum(["guest", "user", "admin"]),
});
