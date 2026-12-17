// server/src/app.js
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import dotenv from "dotenv";
import authRoutes from "./routes/auth.routes.js";
import tripsRoutes from "./routes/trips.routes.js";
import bookingsRoutes from "./routes/bookings.routes.js";
import dashboardRoutes from "./routes/dashboard.routes.js";
import paymentsRoutes from "./routes/payments.routes.js";
import { handleStripeWebhook } from "./controllers/webhooks.controller.js";
import { errorHandler } from "./middlewares/error.middleware.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

app.disable("x-powered-by");
app.use(helmet());

const allowedOrigins = (
  process.env.CLIENT_URL ||
  "http://localhost:5173,https://venta-de-billetes-web.vercel.app"
)
  .split(",")
  .map((origin) => origin.trim().replace(/\/$/, ""))
  .filter(Boolean);

const vercelPreviewRegex =
  /^https:\/\/venta-de-billetes-(?:web-)?[a-z0-9-]+-cyrille514\.vercel\.app$/;

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) {
        return callback(null, true);
      }

      const normalizedOrigin = origin.trim().replace(/\/$/, "");

      if (
        allowedOrigins.includes(normalizedOrigin) ||
        vercelPreviewRegex.test(normalizedOrigin)
      ) {
        return callback(null, true);
      }

      console.warn("CORS bloqueado para origen:", origin);
      const corsError = new Error("Origen no permitido por CORS");
      corsError.statusCode = 403;
      return callback(corsError);
    },
    credentials: true,
  }),
);

// Doit rester AVANT express.json() pour conserver le Buffer brut
app.post(
  "/api/webhooks/stripe",
  express.raw({ type: "application/json" }),
  handleStripeWebhook,
);

const sensitiveLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Demasiadas peticiones, inténtalo más tarde" },
});

app.use(express.json({ limit: "100kb" }));

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
app.use("/api/auth", sensitiveLimiter, authRoutes);
app.use("/api/trips", tripsRoutes);
app.use("/api/bookings", bookingsRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/payments", sensitiveLimiter, paymentsRoutes);
app.use(errorHandler);

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`API escuchando en http://localhost:${PORT}`);
  });
}

export default app;
