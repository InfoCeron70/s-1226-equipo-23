import express from "express";
import cors from "cors";
import helmet from "helmet";
import { env } from "./config/env";
import { apiLimiter } from "./middlewares/rateLimit.middleware";
import { errorHandler, notFoundHandler } from "./middlewares/error.middleware";
import authRoutes from "./modules/auth/auth.routes";
import usersRoutes from "./modules/users/users.routes";
import projectsRoutes from "./modules/projects/projects.routes";
import samplesRoutes from "./modules/samples/samples.routes";
import tutorialsRoutes from "./modules/tutorials/tutorials.routes";
import gamificationRoutes from "./modules/gamification/gamification.routes";
import assistantRoutes from "./modules/assistant/assistant.routes";

const app = express();

// Seguridad HTTP y CORS restringido al frontend
app.use(helmet());
app.use(
  cors({
    origin: env.FRONTEND_URL,
    credentials: true,
  })
);
app.use(express.json({ limit: "200kb" }));
app.use("/api", apiLimiter);

app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "codevibe-backend" });
});

app.use("/api/auth", authRoutes);
app.use("/api/users", usersRoutes);
app.use("/api/projects", projectsRoutes);
app.use("/api/samples", samplesRoutes);
app.use("/api/tutorials", tutorialsRoutes);
app.use("/api/gamification", gamificationRoutes);
app.use("/api/assistant", assistantRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
