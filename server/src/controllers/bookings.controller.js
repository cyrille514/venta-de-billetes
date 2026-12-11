import { createAtomicBooking } from "../services/bookings.service.js";

export async function createBooking(req, res, next) {
  try {
    const { tripId, passengerName, passengerEmail, seatsCount } = req.body;

    if (!tripId || !passengerName?.trim() || !passengerEmail?.trim()) {
      return res.status(400).json({
        error: "Datos de reserva incompletos",
        code: "VALIDATION_ERROR",
      });
    }

    const result = await createAtomicBooking({
      tripId: Number(tripId),
      passengerName: passengerName.trim(),
      passengerEmail: passengerEmail.trim(),
      seatsCount: Number(seatsCount) || 1,
      userId: req.user?.id || null,
    });

    return res.status(201).json(result);
  } catch (err) {
    return next(err);
  }
}
