import bcrypt from "bcryptjs";
import jwt, { SignOptions } from "jsonwebtoken";
import { Role } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { env } from "../../config/env";
import { HttpError } from "../../utils/httpError";
import { toFrontendRole } from "../../utils/roleMapper";
import { getLevelProgress } from "../../utils/gamification";

function signToken(user: { id: string; email: string; username: string; role: Role }) {
  const options: SignOptions = {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"],
  };
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      username: user.username,
      role: user.role,
    },
    env.JWT_SECRET,
    options
  );
}

function serializeUser(user: {
  id: string;
  email: string;
  username: string;
  role: Role;
  avatarUrl: string | null;
  bio: string | null;
  xp: number;
  level: number;
  createdAt: Date;
}) {
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    role: toFrontendRole(user.role),
    avatarUrl: user.avatarUrl,
    bio: user.bio,
    ...getLevelProgress(user.xp),
    createdAt: user.createdAt,
  };
}

export async function registerUser(input: { email: string; username: string; password: string }) {
  const existing = await prisma.user.findFirst({
    where: {
      OR: [{ email: input.email }, { username: input.username }],
    },
  });

  if (existing) {
    throw new HttpError(409, "El correo o nombre de usuario ya está registrado.");
  }

  const passwordHash = await bcrypt.hash(input.password, 10);

  const user = await prisma.user.create({
    data: {
      email: input.email,
      username: input.username,
      passwordHash,
      role: Role.USER,
    },
  });

  return {
    token: signToken(user),
    user: serializeUser(user),
  };
}

export async function loginUser(input: { email: string; password: string }) {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  if (!user) {
    throw new HttpError(401, "Credenciales inválidas.");
  }

  const matches = await bcrypt.compare(input.password, user.passwordHash);
  if (!matches) {
    throw new HttpError(401, "Credenciales inválidas.");
  }

  return {
    token: signToken(user),
    user: serializeUser(user),
  };
}

export async function getCurrentUser(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new HttpError(404, "Usuario no encontrado.");
  }
  return serializeUser(user);
}
