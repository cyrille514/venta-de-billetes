import { Router } from "express";
import {
  createCheckoutSession,
  verifyPaymentSession,
} from "../controllers/payments.controller.js";

const router = Router();

router.post("/create-checkout-session", createCheckoutSession);
router.get("/verify-session", verifyPaymentSession);

export default router;
