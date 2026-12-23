import { Role } from "@prisma/client";

export type FrontendRole = "guest" | "user" | "admin";

export function toFrontendRole(role: Role): FrontendRole {
  return role.toLowerCase() as FrontendRole;
}

export function fromFrontendRole(role: FrontendRole): Role {
  switch (role) {
    case "admin":
      return Role.ADMIN;
    case "guest":
      return Role.GUEST;
    default:
      return Role.USER;
  }
}
