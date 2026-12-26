import { pool } from "../config/db.js";
import { createAtomicBooking } from "../services/bookings.service.js";

function parsePositiveInt(value) {
  const num = Number(value);
  return Number.isInteger(num) && num > 0 ? num : null;
}

export async function createBooking(req, res, next) {
  try {
    const {
      tripId,
      segments,
      passengerName,
      passengerEmail,
      seatsCount,
      passengers,
      baggage,
      infantNeedsSeat,
    } = req.body || {};

    const trimmedName = String(passengerName || "").trim();
    const trimmedEmail = String(passengerEmail || "")
      .trim()
      .toLowerCase();

    if (!trimmedName || !trimmedEmail) {
      return res.status(400).json({
        error: "Datos de reserva incompletos",
        code: "VALIDATION_ERROR",
      });
    }

    const numericTripId = tripId ? parsePositiveInt(tripId) : null;
    const validSegments =
      Array.isArray(segments) && segments.length > 0 ? segments : null;

    if (!numericTripId && !validSegments) {
      return res.status(400).json({
        error: "Debes indicar un trayecto o segmentos válidos",
        code: "VALIDATION_ERROR",
      });
    }

    const result = await createAtomicBooking({
      tripId: numericTripId,
      segments: validSegments,
      passengerName: trimmedName,
      passengerEmail: trimmedEmail,
      seatsCount: seatsCount ? parsePositiveInt(seatsCount) : 1,
      passengers: passengers || {},
      baggage: baggage || {},
      infantNeedsSeat: Boolean(infantNeedsSeat),
      userId: req.user?.id || null,
    });

    return res.status(201).json(result);
  } catch (err) {
    return next(err);
  }
}

export async function listBookings(req, res, next) {
  try {
    const role = String(req.user?.role || "").toLowerCase();
    const isStaff = ["admin", "operator", "staff"].includes(role);

    const query = isStaff
      ? `SELECT
           b.*,
           t.origin,
           t.destination
         FROM bookings b
         LEFT JOIN trips t ON t.id = b.trip_id
         ORDER BY b.id DESC
         LIMIT 50`
      : `SELECT
           b.*,
           t.origin,
           t.destination
         FROM bookings b
         LEFT JOIN trips t ON t.id = b.trip_id
         WHERE b.user_id = ?
         ORDER BY b.id DESC
         LIMIT 50`;

    const params = isStaff ? [] : [req.user?.id];
    const [rows] = await pool.query(query, params);

    return res.json({ bookings: rows });
  } catch (err) {
    console.error("Error en listBookings:", err);
    return res.status(500).json({
      error: "Error al listar reservas",
      code: "LIST_BOOKINGS_ERROR",
    });
  }
}
