import Stripe from "stripe";
import { pool } from "../config/db.js";

const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
const stripe = stripeSecretKey ? new Stripe(stripeSecretKey) : null;
const isProduction = process.env.NODE_ENV === "production";
const ALLOWED_PAYMENT_METHODS = new Set([
  "card",
  "link",
  "klarna",
  "amazon_pay",
]);

function parsePositiveInt(value) {
  const num = Number(value);
  return Number.isInteger(num) && num > 0 ? num : null;
}

function getSafeErrorMessage(err, fallbackMessage) {
  if (!isProduction) {
    return (
      err?.raw?.message || err?.sqlMessage || err?.message || fallbackMessage
    );
  }
  return fallbackMessage;
}

function resolveClientUrl(req) {
  const allowedClientUrls = (process.env.CLIENT_URL || "http://localhost:5173")
    .split(",")
    .map((url) => url.trim().replace(/\/$/, ""))
    .filter(Boolean);

  const requestOrigin = req.headers.origin
    ? req.headers.origin.trim().replace(/\/$/, "")
    : "";

  if (requestOrigin && allowedClientUrls.includes(requestOrigin)) {
    return requestOrigin;
  }

  return (
    allowedClientUrls.find((url) => url.startsWith("https://")) ||
    allowedClientUrls[0] ||
    "http://localhost:5173"
  );
}

async function fetchBookingWithTrip(bookingId) {
  const [rows] = await pool.query(
    `SELECT
       b.id AS booking_id,
       b.user_id,
       b.trip_id,
       b.locator_code,
       b.passenger_name,
       b.passenger_email,
       b.seats_count,
       b.adults_count,
       b.minors_count,
       b.infants_count,
       b.cabin_bags_count,
       b.checked_bags_count,
       b.baggage_fee_cents,
       b.total_amount_cents,
       b.currency,
       b.status AS booking_status,
       t.operator_name,
       t.transport_type,
       t.origin,
       t.destination,
       t.departure_at,
       t.arrival_at
     FROM bookings b
     INNER JOIN trips t ON t.id = b.trip_id
     WHERE b.id = ?
     LIMIT 1`,
    [bookingId],
  );

  return rows[0] || null;
}

async function fetchBookingSegmentsAndSeats(bookingId) {
  const [segmentRows] = await pool.query(
    `SELECT
       bs.id,
       bs.booking_id,
       bs.trip_id,
       bs.segment_order,
       bs.seats_count,
       bs.amount_cents,
       bs.status,
       t.operator_name,
       t.transport_type,
       t.origin,
       t.destination,
       t.departure_at,
       t.arrival_at
     FROM booking_segments bs
     LEFT JOIN trips t ON t.id = bs.trip_id
     WHERE bs.booking_id = ?
     ORDER BY bs.segment_order ASC, bs.id ASC`,
    [bookingId],
  );

  const [seatRows] = await pool.query(
    `SELECT
       id,
       booking_id,
       booking_segment_id,
       trip_id,
       passenger_type,
       seat_code,
       status
     FROM booking_seats
     WHERE booking_id = ?
     ORDER BY booking_segment_id ASC, id ASC`,
    [bookingId],
  );

  const seatsBySegment = new Map();
  for (const seat of seatRows) {
    const key = Number(seat.booking_segment_id);
    if (!seatsBySegment.has(key)) {
      seatsBySegment.set(key, []);
    }
    seatsBySegment.get(key).push({
      id: seat.id,
      passenger_type: seat.passenger_type,
      seat_code: seat.seat_code,
      status: seat.status,
    });
  }

  const segments = segmentRows.map((seg) => ({
    id: seg.id,
    order: seg.segment_order,
    seats_count: seg.seats_count,
    amount_cents: seg.amount_cents,
    status: seg.status,
    seats: seatsBySegment.get(Number(seg.id)) || [],
    trip: {
      id: seg.trip_id,
      operator_name: seg.operator_name,
      transport_type: seg.transport_type,
      origin: seg.origin,
      destination: seg.destination,
      departure_at: seg.departure_at,
      arrival_at: seg.arrival_at,
    },
  }));

  return { segments, seats: seatRows };
}

function buildTicketPayload(row, paymentMethod, details = {}) {
  const { segments = [], seats = [] } = details;
  const routeSummary =
    segments.length > 1
      ? `${segments[0].trip.origin} → ${segments[segments.length - 1].trip.destination} (${segments.length} tramos)`
      : `${row.origin} → ${row.destination}`;

  return {
    booking: {
      id: row.booking_id,
      locator_code: row.locator_code,
      seats_count: row.seats_count,
      passengers: {
        adults: Number(row.adults_count ?? row.seats_count ?? 1),
        minors: Number(row.minors_count ?? 0),
        infants: Number(row.infants_count ?? 0),
      },
      baggage: {
        cabin: Number(row.cabin_bags_count ?? 0),
        checked: Number(row.checked_bags_count ?? 0),
        fee_cents: Number(row.baggage_fee_cents ?? 0),
      },
      total_amount_cents: row.total_amount_cents,
      currency: row.currency || "EUR",
      status: row.booking_status,
      payment_method: paymentMethod || "card",
      route_summary: routeSummary,
    },
    trip: {
      id: row.trip_id,
      operator_name: row.operator_name,
      transport_type: row.transport_type,
      origin: row.origin,
      destination: row.destination,
      departure_at: row.departure_at,
      arrival_at: row.arrival_at,
    },
    segments,
    seats,
    passengerName: row.passenger_name,
    passengerEmail: row.passenger_email,
  };
}

function canAccessBooking(req, row) {
  if (!req.user) {
    return false;
  }
  const role = String(req.user.role || "").toLowerCase();
  if (role === "admin" || role === "staff" || role === "operator") {
    return true;
  }
  return (
    row.user_id != null &&
    req.user.id != null &&
    Number(row.user_id) === Number(req.user.id)
  );
}

async function incrementTripSeats(connection, tripId, seatsToRestore) {
  const safeSeats = Math.max(1, parsePositiveInt(seatsToRestore) || 1);
  for (const colName of ["available_seats", "seats_available"]) {
    try {
      await connection.query(
        `UPDATE trips SET \`${colName}\` = \`${colName}\` + ? WHERE id = ?`,
        [safeSeats, tripId],
      );
      return;
    } catch (seatErr) {
      if (seatErr?.code !== "ER_BAD_FIELD_ERROR") {
        throw seatErr;
      }
    }
  }
}

export async function createCheckoutSession(req, res) {
  try {
    const { bookingId, paymentMethod = "card" } = req.body || {};
    const numericBookingId = parsePositiveInt(bookingId);

    if (!numericBookingId) {
      return res.status(400).json({ error: "bookingId invalide" });
    }

    const safePaymentMethod = ALLOWED_PAYMENT_METHODS.has(paymentMethod)
      ? paymentMethod
      : "card";

    const row = await fetchBookingWithTrip(numericBookingId);
    if (!row) {
      return res.status(404).json({ error: "Reserva no encontrada" });
    }

    if (row.user_id != null && !canAccessBooking(req, row)) {
      return res.status(403).json({ error: "Acceso denegado a esta reserva" });
    }

    if (row.booking_status === "confirmed") {
      return res.status(409).json({ error: "La reserva ya está confirmada" });
    }

    if (
      row.booking_status === "refunded" ||
      row.booking_status === "cancelled"
    ) {
      return res.status(400).json({
        error: "No se puede pagar una reserva cancelada o reembolsada",
      });
    }

    const amountCents = Number(row.total_amount_cents);
    if (!Number.isInteger(amountCents) || amountCents <= 0) {
      return res.status(400).json({ error: "Importe de reserva inválido" });
    }

    const currency = (row.currency || "EUR").toUpperCase();
    const clientUrl = resolveClientUrl(req);
    const { segments, seats } = await fetchBookingSegmentsAndSeats(
      row.booking_id,
    );

    if (!stripe) {
      const allowSimulation =
        !isProduction && process.env.ALLOW_LOCAL_PAYMENT_SIMULATION === "true";

      if (!allowSimulation) {
        return res
          .status(500)
          .json({ error: "Pasarela de pago no configurada en el servidor" });
      }

      const localPaymentId = `local_${row.booking_id}_${Date.now()}`;

      await pool.query(
        `INSERT INTO payments (
           booking_id,
           provider,
           provider_payment_id,
           provider_checkout_session_id,
           payment_method_type,
           amount_cents,
           currency,
           status,
           paid_at
         ) VALUES (?, 'local_test', ?, NULL, ?, ?, ?, 'succeeded', NOW())`,
        [
          row.booking_id,
          localPaymentId,
          safePaymentMethod,
          amountCents,
          currency,
        ],
      );

      await pool.query(
        `UPDATE bookings SET status = 'confirmed', updated_at = NOW() WHERE id = ?`,
        [row.booking_id],
      );

      await pool.query(
        `UPDATE booking_segments SET status = 'confirmed' WHERE booking_id = ?`,
        [row.booking_id],
      );

      await pool.query(
        `UPDATE booking_seats SET status = 'confirmed' WHERE booking_id = ? AND status <> 'released'`,
        [row.booking_id],
      );

      const confirmedRow = { ...row, booking_status: "confirmed" };

      return res.json({
        simulated: true,
        paid: true,
        ticket: buildTicketPayload(confirmedRow, safePaymentMethod, {
          segments,
          seats,
        }),
      });
    }

    const routeLabel =
      segments.length > 1
        ? `${segments[0].trip.origin} → ${segments[segments.length - 1].trip.destination} (${segments.length} tramos)`
        : `${row.origin} → ${row.destination} (${row.operator_name})`;

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: row.passenger_email,
      line_items: [
        {
          price_data: {
            currency: currency.toLowerCase(),
            unit_amount: amountCents,
            product_data: {
              name: `Billete ${routeLabel}`,
              description: `Localizador ${row.locator_code} · Pasajero: ${row.passenger_name}`,
            },
          },
          quantity: 1,
        },
      ],
      metadata: {
        bookingId: String(row.booking_id),
        locatorCode: row.locator_code,
        selectedMethod: safePaymentMethod,
      },
      success_url: `${clientUrl}/?payment=success&bookingId=${row.booking_id}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${clientUrl}/?payment=cancelled&bookingId=${row.booking_id}`,
    });

    await pool.query(
      `INSERT INTO payments (
         booking_id,
         provider,
         provider_payment_id,
         provider_checkout_session_id,
         payment_method_type,
         amount_cents,
         currency,
         status
       ) VALUES (?, 'stripe', ?, ?, ?, ?, ?, 'pending')`,
      [
        row.booking_id,
        session.id,
        session.id,
        safePaymentMethod,
        amountCents,
        currency,
      ],
    );

    return res.json({ url: session.url, sessionId: session.id });
  } catch (err) {
    console.error("Error en createCheckoutSession:", err);
    return res.status(500).json({
      error: getSafeErrorMessage(err, "Error al iniciar el pago en línea"),
    });
  }
}

export async function verifyPaymentSession(req, res) {
  try {
    const { session_id: sessionId, bookingId } = req.query;
    const numericBookingId = bookingId ? parsePositiveInt(bookingId) : null;
    const validSessionId =
      typeof sessionId === "string" && sessionId.trim().length > 0
        ? sessionId.trim()
        : null;

    if (!numericBookingId && !validSessionId) {
      return res
        .status(400)
        .json({ error: "Falta session_id o bookingId válido" });
    }

    if (stripe && !validSessionId) {
      return res.status(400).json({ error: "Falta session_id de Stripe" });
    }

    let targetBookingId = numericBookingId;
    let paymentIntentOrSessionId = validSessionId;
    let resolvedMethod = null;

    if (stripe && validSessionId) {
      const session = await stripe.checkout.sessions.retrieve(validSessionId, {
        expand: ["payment_intent.payment_method"],
      });

      if (session.payment_status !== "paid") {
        return res
          .status(400)
          .json({ paid: false, error: "El pago aún no está completado" });
      }

      const metaBookingId = parsePositiveInt(session.metadata?.bookingId);
      if (
        targetBookingId &&
        metaBookingId &&
        targetBookingId !== metaBookingId
      ) {
        return res
          .status(400)
          .json({ error: "La sesión no corresponde a la reserva indicada" });
      }
      targetBookingId = metaBookingId || targetBookingId;

      paymentIntentOrSessionId =
        typeof session.payment_intent === "string"
          ? session.payment_intent
          : session.payment_intent?.id || session.id;

      resolvedMethod =
        session.payment_intent?.payment_method?.type ||
        session.payment_method_types?.[0] ||
        session.metadata?.selectedMethod ||
        "card";
    }

    if (!targetBookingId) {
      return res
        .status(400)
        .json({ error: "No se pudo identificar la reserva" });
    }

    const existingRow = await fetchBookingWithTrip(targetBookingId);
    if (!existingRow) {
      return res.status(404).json({ error: "Reserva no encontrada" });
    }

    if (existingRow.user_id != null && !canAccessBooking(req, existingRow)) {
      return res.status(403).json({ error: "Acceso denegado a esta reserva" });
    }

    if (validSessionId) {
      await pool.query(
        `UPDATE payments
         SET status = 'succeeded',
             provider_payment_id = COALESCE(?, provider_payment_id),
             payment_method_type = COALESCE(?, payment_method_type),
             paid_at = COALESCE(paid_at, NOW())
         WHERE provider_checkout_session_id = ?`,
        [paymentIntentOrSessionId, resolvedMethod, validSessionId],
      );
    }

    await pool.query(
      `UPDATE bookings
       SET status = 'confirmed', updated_at = NOW()
       WHERE id = ? AND status <> 'refunded'`,
      [targetBookingId],
    );

    await pool.query(
      `UPDATE booking_segments
       SET status = 'confirmed'
       WHERE booking_id = ? AND status <> 'refunded'`,
      [targetBookingId],
    );

    await pool.query(
      `UPDATE booking_seats
       SET status = 'confirmed'
       WHERE booking_id = ? AND status <> 'released'`,
      [targetBookingId],
    );

    const row = (await fetchBookingWithTrip(targetBookingId)) || existingRow;
    const { segments, seats } =
      await fetchBookingSegmentsAndSeats(targetBookingId);

    return res.json({
      paid: true,
      ticket: buildTicketPayload(row, resolvedMethod || "card", {
        segments,
        seats,
      }),
    });
  } catch (err) {
    console.error("Error en verifyPaymentSession:", err);
    return res.status(500).json({
      error: getSafeErrorMessage(err, "Error al verificar el pago"),
    });
  }
}

export async function refundPayment(req, res) {
  const numericBookingId = parsePositiveInt(req.params.bookingId);
  if (!numericBookingId) {
    return res.status(400).json({ error: "bookingId inválido" });
  }

  let connection;
  let inTransaction = false;

  try {
    const [bookingRows] = await pool.query(
      `SELECT id, user_id, trip_id, seats_count, status AS booking_status
       FROM bookings
       WHERE id = ?
       LIMIT 1`,
      [numericBookingId],
    );
    const booking = bookingRows[0];
    if (!booking) {
      return res.status(404).json({ error: "Reserva no encontrada" });
    }

    if (!canAccessBooking(req, booking)) {
      return res
        .status(403)
        .json({ error: "Acceso denegado para reembolsar esta reserva" });
    }

    const [paymentRows] = await pool.query(
      `SELECT id, provider, provider_payment_id, provider_checkout_session_id, status AS payment_status
       FROM payments
       WHERE booking_id = ?
       ORDER BY id DESC
       LIMIT 1`,
      [numericBookingId],
    );
    const payment = paymentRows[0];
    if (!payment) {
      return res
        .status(404)
        .json({ error: "No hay pago registrado para esta reserva" });
    }

    if (
      payment.payment_status === "refunded" ||
      booking.booking_status === "refunded"
    ) {
      return res.status(400).json({ error: "Este billete ya fue reembolsado" });
    }

    if (payment.payment_status !== "succeeded") {
      return res
        .status(400)
        .json({ error: "Solo se pueden reembolsar pagos completados" });
    }

    let alreadyRefundedOnStripe = false;
    let paymentIntentId = payment.provider_payment_id;

    if (stripe && payment.provider === "stripe") {
      if (
        !paymentIntentId?.startsWith("pi_") &&
        payment.provider_checkout_session_id
      ) {
        const session = await stripe.checkout.sessions.retrieve(
          payment.provider_checkout_session_id,
        );
        paymentIntentId =
          typeof session.payment_intent === "string"
            ? session.payment_intent
            : session.payment_intent?.id || null;
      }

      if (paymentIntentId?.startsWith("pi_")) {
        try {
          await stripe.refunds.create({
            payment_intent: paymentIntentId,
          });
        } catch (stripeErr) {
          const stripeMsg = stripeErr?.raw?.message || stripeErr?.message || "";
          alreadyRefundedOnStripe =
            stripeErr?.code === "charge_already_refunded" ||
            /already been refunded/i.test(stripeMsg);

          if (!alreadyRefundedOnStripe) {
            throw stripeErr;
          }
        }
      }
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();
    inTransaction = true;

    const [lockedRows] = await connection.query(
      `SELECT
         b.id AS booking_id,
         b.user_id,
         b.trip_id,
         b.seats_count,
         b.status AS booking_status,
         p.id AS payment_id,
         p.provider_payment_id,
         p.status AS payment_status
       FROM bookings b
       INNER JOIN payments p ON p.booking_id = b.id
       WHERE b.id = ?
       ORDER BY p.id DESC
       LIMIT 1
       FOR UPDATE`,
      [numericBookingId],
    );

    const record = lockedRows[0];
    if (!record) {
      await connection.rollback();
      inTransaction = false;
      return res.status(404).json({ error: "Pago o reserva no encontrados" });
    }

    if (
      record.payment_status === "refunded" ||
      record.booking_status === "refunded"
    ) {
      await connection.rollback();
      inTransaction = false;
      return res.status(400).json({ error: "Este billete ya fue reembolsado" });
    }

    if (record.payment_status !== "succeeded") {
      await connection.rollback();
      inTransaction = false;
      return res
        .status(400)
        .json({ error: "Solo se pueden reembolsar pagos completados" });
    }

    const resolvedPaymentId =
      paymentIntentId?.startsWith("pi_") &&
      record.provider_payment_id !== paymentIntentId
        ? paymentIntentId
        : record.provider_payment_id;

    await connection.query(
      `UPDATE payments
       SET status = 'refunded', provider_payment_id = ?
       WHERE id = ?`,
      [resolvedPaymentId, record.payment_id],
    );

    await connection.query(
      `UPDATE bookings SET status = 'refunded', updated_at = NOW() WHERE id = ?`,
      [record.booking_id],
    );

    await connection.query(
      `UPDATE booking_seats SET status = 'released' WHERE booking_id = ?`,
      [record.booking_id],
    );

    await connection.query(
      `UPDATE booking_segments SET status = 'refunded' WHERE booking_id = ?`,
      [record.booking_id],
    );

    if (!alreadyRefundedOnStripe) {
      const [segmentRows] = await connection.query(
        `SELECT trip_id, seats_count
         FROM booking_segments
         WHERE booking_id = ?`,
        [record.booking_id],
      );

      if (segmentRows.length > 0) {
        for (const seg of segmentRows) {
          if (seg.trip_id) {
            await incrementTripSeats(connection, seg.trip_id, seg.seats_count);
          }
        }
      } else if (record.trip_id) {
        await incrementTripSeats(
          connection,
          record.trip_id,
          record.seats_count,
        );
      }
    }

    await connection.commit();
    inTransaction = false;

    return res.json({
      refunded: true,
      alreadyRefundedOnStripe,
      bookingId: numericBookingId,
    });
  } catch (err) {
    if (connection && inTransaction) {
      try {
        await connection.rollback();
      } catch {
        // Ignorer l'erreur de rollback si la connexion est déjà fermée
      }
    }
    console.error("Error en refundPayment:", err);
    return res.status(500).json({
      error: getSafeErrorMessage(err, "Error al procesar el reembolso"),
      code: err?.code || "REFUND_ERROR",
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
}
