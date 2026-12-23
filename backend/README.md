# CodeVibe — Backend (Node.js + TypeScript + Express + Prisma)

API REST con alcance de **Sprint 1 (Semana 2)** y **Sprint 2 (Semana 2–3)** de CodeVibe, alineada con el contrato RBAC del PR #8 (`role`: `guest | user | admin`, `authorId` en proyectos).

## Puesta en marcha

1. Copia el contenido de esta carpeta dentro de `backend/` en el monorepo `s-1226-equipo-23`.
2. Instala dependencias:
   ```bash
   npm install
   ```
3. Configura variables de entorno:
   ```bash
   cp .env.example .env
   ```
   Completa `DATABASE_URL` / `DIRECT_URL` (PostgreSQL o Supabase) y `JWT_SECRET`.
4. Genera cliente, aplica migraciones y carga datos semilla:
   ```bash
   npm run prisma:generate
   npm run prisma:migrate -- --name init
   npm run prisma:seed
   ```
5. Levanta en desarrollo:
   ```bash
   npm run dev
   ```

Usuarios de prueba creados por el seed:
- **Admin:** `admin@codevibe.dev` / `Admin1234!`
- **User:** `demo@codevibe.dev` / `CodeVibe1234!`

## Seguridad implementada
- Hash de contraseñas con `bcryptjs`.
- Autenticación con **JWT** (`Bearer <token>`) y expiración configurable.
- **RBAC** (`guest`, `user`, `admin`) mediante `requireRole(...)`.
- Validación de propiedad (`authorId === req.user.id` o `admin`) en edición/borrado de proyectos (`RNF-06`).
- Validación de entradas con **Zod**, cabeceras **Helmet**, **CORS** restringido a `FRONTEND_URL` y **rate limiting** por ruta (`/auth`, `/assistant`, `/api`).
- Proxy seguro para el tutor IA (`AI_API_KEY` nunca se expone en el frontend) con *fallback* pedagógico automático si no hay clave configurada.

## Endpoints principales

| Módulo | Método | Ruta | Auth / Rol |
| --- | --- | --- | --- |
| Health | GET | `/health` | Público |
| Auth | POST | `/api/auth/register` | Público |
| Auth | POST | `/api/auth/login` | Público |
| Auth | GET | `/api/auth/me` | JWT |
| Auth | POST | `/api/auth/logout` | Público |
| Users | GET | `/api/users/me/profile` | JWT |
| Users | PATCH | `/api/users/me` | JWT |
| Users | GET | `/api/users` | Admin |
| Users | PATCH | `/api/users/:id/role` | Admin |
| Projects | GET | `/api/projects/public` | Público |
| Projects | GET | `/api/projects/mine` | JWT |
| Projects | GET | `/api/projects/:id` | Público si `isPublic`, sino autor/admin |
| Projects | POST | `/api/projects` | User / Admin |
| Projects | PATCH | `/api/projects/:id` | Autor (`authorId`) o Admin |
| Projects | DELETE | `/api/projects/:id` | Autor (`authorId`) o Admin |
| Samples | GET | `/api/samples` | Público (`?category=&tag=`) |
| Samples | GET | `/api/samples/:id` | Público |
| Samples | POST / DELETE | `/api/samples` / `/:id` | Admin |
| Tutorials | GET | `/api/tutorials` | Público (incluye progreso si envía JWT) |
| Tutorials | GET | `/api/tutorials/:slug` | Público (incluye progreso si envía JWT) |
| Tutorials | POST | `/api/tutorials/:id/complete` | User / Admin (otorga XP + badges) |
| Gamification | GET | `/api/gamification/badges` | Público |
| Gamification | GET | `/api/gamification/me` | JWT |
| Assistant IA | POST | `/api/assistant/tutor` | User / Admin (rate limit + pistas progresivas) |
