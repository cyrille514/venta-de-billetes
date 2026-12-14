import Stripe from "stripe";
import { pool } from "../config/db.js";

const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
const stripe = stripeSecretKey ? new Stripe(stripeSecretKey) : null;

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
       b.trip_id,
       b.locator_code,
       b.passenger_name,
       b.passenger_email,
       b.seats_count,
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

export async function createCheckoutSession(req, res) {
  try {
    const { bookingId, paymentMethod = "card" } = req.body;
    const numericBookingId = Number(bookingId);

    if (!numericBookingId) {
      return res.status(400).json({ error: "bookingId es obligatorio" });
    }

    const row = await fetchBookingWithTrip(numericBookingId);
    if (!row) {
      return res.status(404).json({ error: "Reserva no encontrada" });
    }

    const clientUrl = resolveClientUrl(req);
    const amountCents = Number(row.total_amount_cents);
    const currency = (row.currency || "EUR").toUpperCase();

    if (!stripe) {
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
        [row.booking_id, localPaymentId, paymentMethod, amountCents, currency],
      );

      await pool.query(
        `UPDATE bookings SET status = 'confirmed', updated_at = NOW() WHERE id = ?`,
        [row.booking_id],
      );

      return res.json({
        simulated: true,
        paid: true,
        ticket: {
          booking: {
            id: row.booking_id,
            locator_code: row.locator_code,
            seats_count: row.seats_count,
            total_amount_cents: amountCents,
            currency,
            status: "confirmed",
            payment_method: paymentMethod,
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
          passengerName: row.passenger_name,
          passengerEmail: row.passenger_email,
        },
      });
    }

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: row.passenger_email,
      line_items: [
        {
          price_data: {
            currency: currency.toLowerCase(),
            unit_amount: amountCents,
            product_data: {
              name: `Billete ${row.origin} → ${row.destination} (${row.operator_name})`,
              description: `Localizador ${row.locator_code} · Pasajero: ${row.passenger_name}`,
            },
          },
          quantity: 1,
        },
      ],
      metadata: {
        bookingId: String(row.booking_id),
        locatorCode: row.locator_code,
        selectedMethod: paymentMethod,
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
        paymentMethod,
        amountCents,
        currency,
      ],
    );

    return res.json({ url: session.url, sessionId: session.id });
  } catch (err) {
    console.error("Error en createCheckoutSession:", err);
    return res.status(500).json({
      error:
        err?.raw?.message ||
        err?.sqlMessage ||
        err?.message ||
        "Error al iniciar el pago en línea",
    });
  }
}

export async function verifyPaymentSession(req, res) {
  try {
    const { session_id: sessionId, bookingId } = req.query;

    if (!bookingId && !sessionId) {
      return res.status(400).json({ error: "Falta session_id o bookingId" });
    }

    let targetBookingId = bookingId ? Number(bookingId) : null;
    let paymentIntentOrSessionId = sessionId || null;
    let resolvedMethod = null;

    if (stripe && sessionId) {
      const session = await stripe.checkout.sessions.retrieve(sessionId, {
        expand: ["payment_intent.payment_method"],
      });

      if (session.payment_status !== "paid") {
        return res
          .status(400)
          .json({ paid: false, error: "El pago aún no está completado" });
      }

      const metaBookingId = session.metadata?.bookingId
        ? Number(session.metadata.bookingId)
        : null;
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

    if (sessionId) {
      await pool.query(
        `UPDATE payments
         SET status = 'succeeded',
             provider_payment_id = COALESCE(?, provider_payment_id),
             payment_method_type = COALESCE(?, payment_method_type),
             paid_at = COALESCE(paid_at, NOW())
         WHERE provider_checkout_session_id = ?`,
        [paymentIntentOrSessionId, resolvedMethod, sessionId],
      );
    }

    await pool.query(
      `UPDATE bookings SET status = 'confirmed', updated_at = NOW() WHERE id = ?`,
      [targetBookingId],
    );

    const row = await fetchBookingWithTrip(targetBookingId);
    if (!row) {
      return res.status(404).json({ error: "Reserva no encontrada" });
    }

    return res.json({
      paid: true,
      ticket: {
        booking: {
          id: row.booking_id,
          locator_code: row.locator_code,
          seats_count: row.seats_count,
          total_amount_cents: row.total_amount_cents,
          currency: row.currency || "EUR",
          status: row.booking_status,
          payment_method: resolvedMethod || "card",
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
        passengerName: row.passenger_name,
        passengerEmail: row.passenger_email,
      },
    });
  } catch (err) {
    console.error("Error en verifyPaymentSession:", err);
    return res.status(500).json({
      error:
        err?.raw?.message ||
        err?.sqlMessage ||
        err?.message ||
        "Error al verificar el pago",
    });
  }
}

export async function refundPayment(req, res) {
  const numericBookingId = Number(req.params.bookingId);
  if (!numericBookingId) {
    return res.status(400).json({ error: "bookingId es obligatorio" });
  }

  const connection = await pool.getConnection();
  let inTransaction = false;

  try {
    await connection.beginTransaction();
    inTransaction = true;

    const [rows] = await connection.query(
      `SELECT
         b.id AS booking_id,
         b.trip_id,
         b.seats_count,
         b.status AS booking_status,
         p.id AS payment_id,
         p.provider,
         p.provider_payment_id,
         p.status AS payment_status
       FROM bookings b
       INNER JOIN payments p ON p.booking_id = b.id
       WHERE b.id = ?
       ORDER BY p.id DESC
       LIMIT 1`,
      [numericBookingId],
    );

    const record = rows[0];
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

    let alreadyRefundedOnStripe = false;

    if (
      stripe &&
      record.provider === "stripe" &&
      record.provider_payment_id?.startsWith("pi_")
    ) {
      try {
        await stripe.refunds.create({
          payment_intent: record.provider_payment_id,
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

    await connection.query(
      `UPDATE payments SET status = 'refunded' WHERE id = ?`,
      [record.payment_id],
    );

    await connection.query(
      `UPDATE bookings SET status = 'refunded', updated_at = NOW() WHERE id = ?`,
      [record.booking_id],
    );

    // Ré-incrémente les places disponibles si la colonne existe dans trips
    if (!alreadyRefundedOnStripe && record.trip_id) {
      const seatsToRestore = Number(record.seats_count) || 1;
      for (const colName of ["available_seats", "seats_available"]) {
        try {
          await connection.query(
            `UPDATE trips SET \`${colName}\` = \`${colName}\` + ? WHERE id = ?`,
            [seatsToRestore, record.trip_id],
          );
          break;
        } catch (seatErr) {
          if (seatErr?.code !== "ER_BAD_FIELD_ERROR") {
            throw seatErr;
          }
        }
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
    if (inTransaction) {
      try {
        await connection.rollback();
      } catch {
        // Ignorer l'erreur de rollback si la connexion est déjà fermée
      }
    }
    console.error("Error en refundPayment:", err);
    return res.status(500).json({
      error:
        err?.raw?.message ||
        err?.sqlMessage ||
        err?.message ||
        "Error al procesar el reembolso",
      code: err?.code || "REFUND_ERROR",
    });
  } finally {
    connection.release();
  }
}
