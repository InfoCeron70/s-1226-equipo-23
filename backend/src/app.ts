import express from "express";
import cors from "cors";
import helmet from "helmet";
import { env } from "./config/env";
import { apiLimiter } from "./middlewares/rateLimit.middleware";
import { requestLogger } from "./middlewares/requestLogger.middleware";
import { optionalAuth } from "./middlewares/auth.middleware";
import { errorHandler, notFoundHandler } from "./middlewares/error.middleware";
import authRoutes from "./modules/auth/auth.routes";
import usersRoutes from "./modules/users/users.routes";
import projectsRoutes from "./modules/projects/projects.routes";
import { listPublicHandler } from "./modules/projects/projects.controller";
import samplesRoutes from "./modules/samples/samples.routes";
import tutorialsRoutes from "./modules/tutorials/tutorials.routes";
import gamificationRoutes from "./modules/gamification/gamification.routes";
import assistantRoutes from "./modules/assistant/assistant.routes";
import codeJamsRoutes from "./modules/codejams/codejams.routes";
import rankingRoutes from "./modules/ranking/ranking.routes";
import docsRoutes from "./docs/docs.routes";

const app = express();

// Helmet ajustado para permitir Swagger UI CDN en /api/docs
app.use(
  helmet({
    contentSecurityPolicy: false,
  })
);

// CORS multi-origen (permite dominios separados por coma en FRONTEND_URL)
const allowedOrigins = env.FRONTEND_URL.split(",")
  .map((url) => url.trim().replace(/\/$/, ""))
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin.replace(/\/$/, ""))) {
        return callback(null, true);
      }
      return callback(new Error(`Origen no permitido por CORS: ${origin}`));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: "200kb" }));
app.use(requestLogger);
app.use("/api", apiLimiter);

// Root y Health Checks
app.get("/", (_req, res) => {
  res.json({
    service: "codevibe-backend",
    status: "ok",
    docs: "/api/docs",
    health: "/api/health",
  });
});

app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "codevibe-backend" });
});

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "codevibe-backend" });
});

// Alias de comunidad
app.get("/api/community", optionalAuth, listPublicHandler);

// Módulos principales (Sprints 1–4)
app.use("/api", docsRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/users", usersRoutes);
app.use("/api/projects", projectsRoutes);
app.use("/api/samples", samplesRoutes);
app.use("/api/tutorials", tutorialsRoutes);
app.use("/api/gamification", gamificationRoutes);
app.use("/api/assistant", assistantRoutes);
app.use("/api/code-jams", codeJamsRoutes);
app.use("/api/ranking", rankingRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
