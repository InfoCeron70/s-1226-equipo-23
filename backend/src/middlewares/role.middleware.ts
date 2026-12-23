import { NextFunction, Request, Response } from "express";
import { Role } from "@prisma/client";
import { HttpError } from "../utils/httpError";

export function requireRole(...allowedRoles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new HttpError(401, "No autorizado."));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new HttpError(403, "No tienes permisos para realizar esta acción."));
    }
    return next();
  };
}
