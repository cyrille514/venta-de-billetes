import { Router } from "express";
import {
  createBooking,
  listBookings,
} from "../controllers/bookings.controller.js";
// import { requireAuth } from "../middlewares/auth.middleware.js";

const router = Router();

router.get("/", listBookings); // ou router.get("/", requireAuth, listBookings);
router.post("/", createBooking);

export default router;
