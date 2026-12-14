import { Router } from "express";
import {
  createCheckoutSession,
  verifyPaymentSession,
  refundPayment,
} from "../controllers/payments.controller.js";
// import { requireAuth } from "../middlewares/auth.middleware.js";

const router = Router();

router.post("/create-checkout-session", createCheckoutSession);
router.get("/verify-session", verifyPaymentSession);
router.post("/:bookingId/refund", refundPayment); // ou router.post("/:bookingId/refund", requireAuth, refundPayment);

export default router;
