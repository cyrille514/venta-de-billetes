// server/src/services/bookings.service.js
import crypto from "crypto";
import { pool } from "../config/db.js";
import { AppError } from "./auth.service.js";

export async function searchTrips({
  origin = "",
  destination = "",
  type = "all",
}) {
  const conditions = ["available_seats > 0"];
  const params = [];

  if (origin.trim()) {
    conditions.push("origin LIKE ?");
    params.push(`%${origin.trim()}%`);
  }
  if (destination.trim()) {
    conditions.push("destination LIKE ?");
    params.push(`%${destination.trim()}%`);
  }
  if (type === "train" || type === "bus") {
    conditions.push("transport_type = ?");
    params.push(type);
  }

  const [rows] = await pool.execute(
    `SELECT id, operator_name, transport_type, origin, destination, departure_at, arrival_at, price_cents, available_seats
     FROM trips
     WHERE ${conditions.join(" AND ")}
     ORDER BY departure_at ASC`,
    params,
  );
  return rows;
}

export async function createAtomicBooking({
  tripId,
  passengerName,
  passengerEmail,
  seatsCount = 1,
  userId = null,
}) {
  const qty = Math.max(1, Number(seatsCount) || 1);
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    const [updateResult] = await conn.execute(
      `UPDATE trips
       SET available_seats = available_seats - ?
       WHERE id = ? AND available_seats >= ?`,
      [qty, tripId, qty],
    );

    if (updateResult.affectedRows === 0) {
      throw new AppError(
        "No hay plazas suficientes para este trayecto",
        409,
        "NO_SEATS_AVAILABLE",
      );
    }

    const [tripRows] = await conn.execute(
      `SELECT id, operator_name, transport_type, origin, destination, departure_at, arrival_at, price_cents, available_seats
       FROM trips WHERE id = ?`,
      [tripId],
    );
    const trip = tripRows[0];

    if (!trip) {
      throw new AppError("Trayecto no encontrado", 404, "TRIP_NOT_FOUND");
    }

    const locatorCode = crypto.randomBytes(4).toString("hex").toUpperCase();
    const totalAmountCents = Number(trip.price_cents) * qty;

    const [bookingInsert] = await conn.execute(
      `INSERT INTO bookings (user_id, trip_id, locator_code, passenger_name, passenger_email, seats_count, total_amount_cents, currency, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'EUR', 'pending')`,
      [
        userId,
        tripId,
        locatorCode,
        passengerName,
        passengerEmail,
        qty,
        totalAmountCents,
      ],
    );

    await conn.commit();

    return {
      booking: {
        id: bookingInsert.insertId,
        locator_code: locatorCode,
        passenger_name: passengerName,
        passenger_email: passengerEmail,
        seats_count: qty,
        total_amount_cents: totalAmountCents,
        status: "pending",
      },
      trip,
    };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
