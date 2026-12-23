import { z } from "zod";

export const registerSchema = z.object({
  email: z.string().email("Correo inválido").toLowerCase().trim(),
  username: z
    .string()
    .min(3, "Mínimo 3 caracteres")
    .max(30, "Máximo 30 caracteres")
    .regex(/^[a-zA-Z0-9_]+$/, "Solo letras, números y guion bajo")
    .trim(),
  password: z
    .string()
    .min(8, "La contraseña debe tener al menos 8 caracteres")
    .max(72),
});

export const loginSchema = z.object({
  email: z.string().email("Correo inválido").toLowerCase().trim(),
  password: z.string().min(1, "La contraseña es requerida"),
});
