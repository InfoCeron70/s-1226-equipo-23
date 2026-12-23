# Scripts SQL de CodeVibe (PostgreSQL)

Copia esta carpeta dentro de `backend/database/` para dejar los scripts SQL versionados en el repo.

Los nombres de tablas, enums y columnas coinciden exactamente con `prisma/schema.prisma`, así que el backend en Node.js + Prisma funciona de inmediato contra estas tablas.

## Orden de ejecución
1. `01_schema.sql` — crea las extensiones, enums, tablas e índices.
2. `02_seed.sql` — carga usuarios de prueba, samples, 4 tutoriales, 5 badges y 1 proyecto ejemplo.
3. `03_verify.sql` — valida que todo quedó cargado correctamente.

## Cómo ejecutarlos en Render PostgreSQL (desde PowerShell / psql)
Usa la **External Database URL** que te da Render:

```powershell
psql "<EXTERNAL_DATABASE_URL>" -f backend/database/01_schema.sql
psql "<EXTERNAL_DATABASE_URL>" -f backend/database/02_seed.sql
psql "<EXTERNAL_DATABASE_URL>" -f backend/database/03_verify.sql
```

También puedes copiar y pegar el contenido de `01_schema.sql` y `02_seed.sql` directamente en el **SQL Editor** de Supabase, Neon o DBeaver/pgAdmin.

## Usuarios de prueba
- **Admin:** `admin@codevibe.dev` / `Admin1234!`
- **User:** `demo@codevibe.dev` / `CodeVibe1234!`
