// server/src/app.js
import express from "express";
import cors from "cors";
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

const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim().replace(/\/$/, ""))
  .filter(Boolean);

const vercelPreviewRegex =
  /^https:\/\/venta-de-billetes-wknd-[a-z0-9-]+-cyrille514\.vercel\.app$/;

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) {
        return callback(null, true);
      }

      const normalizedOrigin = origin.replace(/\/$/, "");

      if (
        allowedOrigins.includes(normalizedOrigin) ||
        vercelPreviewRegex.test(normalizedOrigin)
      ) {
        return callback(null, true);
      }

      console.warn("CORS bloqueado para origen:", origin);
      return callback(new Error("Origen no permitido por CORS"));
    },
  }),
);

// Doit rester AVANT app.use(express.json()) pour conserver le Buffer brut
app.post(
  "/api/webhooks/stripe",
  express.raw({ type: "application/json" }),
  handleStripeWebhook,
);

app.use(express.json());

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
app.use("/api/auth", authRoutes);
app.use("/api/trips", tripsRoutes);
app.use("/api/bookings", bookingsRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/payments", paymentsRoutes);
app.use(errorHandler);

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`API escuchando en http://localhost:${PORT}`);
  });
}

export default app;
