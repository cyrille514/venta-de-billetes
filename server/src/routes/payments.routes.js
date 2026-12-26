import { Router } from "express";
import {
  createCheckoutSession,
  verifyPaymentSession,
  refundPayment,
} from "../controllers/payments.controller.js";
import { requireAuth, requireRole } from "../middlewares/auth.middleware.js";

const router = Router();

router.post("/create-checkout-session", createCheckoutSession);
router.get("/verify-session", verifyPaymentSession);
router.post(
  "/:bookingId/refund",
  requireAuth,
  requireRole("admin", "operator", "staff"),
  refundPayment,
);

export default router;
