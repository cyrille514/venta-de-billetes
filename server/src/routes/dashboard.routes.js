import { Router } from "express";
import { summary } from "../controllers/dashboard.controller.js";
import { requireAuth, requireRole } from "../middlewares/auth.middleware.js";

const router = Router();
router.get("/summary", requireAuth, requireRole("operator", "admin"), summary);
export default router;
