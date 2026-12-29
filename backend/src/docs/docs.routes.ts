import { Router } from "express";
import openapiSpec from "./openapi.json";

const router = Router();

router.get("/docs.json", (_req, res) => {
  res.json(openapiSpec);
});

router.get("/docs", (_req, res) => {
  res.type("html").send(`<!DOCTYPE html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <title>CodeVibe API Docs</title>
    <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css" />
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
    <script>
      window.onload = () => {
        window.ui = SwaggerUIBundle({
          url: "/api/docs.json",
          dom_id: "#swagger-ui"
        });
      };
    </script>
  </body>
</html>`);
});

export default router;
