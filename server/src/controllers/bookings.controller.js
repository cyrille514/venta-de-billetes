import { pool } from "../config/db.js";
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

export async function listBookings(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT
         b.*,
         t.origin,
         t.destination
       FROM bookings b
       LEFT JOIN trips t ON t.id = b.trip_id
       ORDER BY b.id DESC
       LIMIT 50`,
    );

    return res.json({ bookings: rows });
  } catch (err) {
    console.error("Error en listBookings:", err);
    return res.status(500).json({
      error: err?.sqlMessage || err?.message || "Error al listar reservas",
      code: err?.code || "LIST_BOOKINGS_ERROR",
    });
  }
}
