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
         b.id,
         b.trip_id,
         b.locator_code,
         b.passenger_name,
         b.passenger_email,
         b.seats_count,
         b.total_amount_cents,
         b.currency,
         b.status,
         b.created_at,
         t.origin,
         t.destination,
         t.operator_name,
         t.transport_type,
         p.provider,
         p.provider_payment_id,
         p.payment_method_type,
         p.status AS payment_status
       FROM bookings b
       INNER JOIN trips t ON t.id = b.trip_id
       LEFT JOIN payments p ON p.id = (
         SELECT p2.id
         FROM payments p2
         WHERE p2.booking_id = b.id
         ORDER BY p2.id DESC
         LIMIT 1
       )
       ORDER BY b.id DESC
       LIMIT 50`,
    );

    return res.json({ bookings: rows });
  } catch (err) {
    return next(err);
  }
}
