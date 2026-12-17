import Stripe from "stripe";
import { pool } from "../config/db.js";

function getStripeContext() {
  const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const stripe = stripeSecretKey ? new Stripe(stripeSecretKey) : null;
  return { stripe, webhookSecret };
}

async function handleCheckoutSessionCompleted(session) {
  // Ne confirmer immédiatement que si Stripe indique le paiement comme réglé
  if (session.payment_status && session.payment_status !== "paid") {
    return;
  }

  const bookingIdFromMeta = session.metadata?.bookingId
    ? Number(session.metadata.bookingId)
    : null;

  const paymentIntentId =
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : session.payment_intent?.id || null;

  const resolvedMethod =
    session.payment_method_types?.[0] ||
    session.metadata?.selectedMethod ||
    "card";

  let targetBookingId =
    Number.isInteger(bookingIdFromMeta) && bookingIdFromMeta > 0
      ? bookingIdFromMeta
      : null;

  if (!targetBookingId && session.id) {
    const [rows] = await pool.query(
      `SELECT booking_id FROM payments WHERE provider_checkout_session_id = ? LIMIT 1`,
      [session.id],
    );
    const foundId = rows[0]?.booking_id ? Number(rows[0].booking_id) : null;
    targetBookingId = Number.isInteger(foundId) && foundId > 0 ? foundId : null;
  }

  if (!targetBookingId) {
    return;
  }

  if (session.id) {
    await pool.query(
      `UPDATE payments
       SET status = 'succeeded',
           provider_payment_id = COALESCE(?, provider_payment_id),
           payment_method_type = COALESCE(?, payment_method_type),
           paid_at = COALESCE(paid_at, NOW())
       WHERE provider_checkout_session_id = ?`,
      [paymentIntentId, resolvedMethod, session.id],
    );
  } else {
    await pool.query(
      `UPDATE payments
       SET status = 'succeeded',
           provider_payment_id = COALESCE(?, provider_payment_id),
           payment_method_type = COALESCE(?, payment_method_type),
           paid_at = COALESCE(paid_at, NOW())
       WHERE booking_id = ?`,
      [paymentIntentId, resolvedMethod, targetBookingId],
    );
  }

  await pool.query(
    `UPDATE bookings
     SET status = 'confirmed', updated_at = NOW()
     WHERE id = ? AND status <> 'refunded'`,
    [targetBookingId],
  );
}

async function handleChargeRefunded(charge) {
  const paymentIntentId =
    typeof charge.payment_intent === "string"
      ? charge.payment_intent
      : charge.payment_intent?.id || null;

  const chargeId = typeof charge.id === "string" ? charge.id : null;

  const lookupIds = [paymentIntentId, chargeId].filter(Boolean);
  if (lookupIds.length === 0) {
    return;
  }

  const placeholders = lookupIds
    .map(() => "p.provider_payment_id = ?")
    .join(" OR ");

  const connection = await pool.getConnection();
  let inTransaction = false;

  try {
    await connection.beginTransaction();
    inTransaction = true;

    const [rows] = await connection.query(
      `SELECT
         p.id AS payment_id,
         p.booking_id,
         p.status AS payment_status,
         b.trip_id,
         b.seats_count,
         b.status AS booking_status
       FROM payments p
       LEFT JOIN bookings b ON b.id = p.booking_id
       WHERE ${placeholders}
       ORDER BY p.id DESC
       LIMIT 1`,
      lookupIds,
    );

    const record = rows[0];
    if (!record) {
      await connection.rollback();
      inTransaction = false;
      return;
    }

    const wasAlreadyRefunded =
      record.payment_status === "refunded" ||
      record.booking_status === "refunded";

    await connection.query(
      `UPDATE payments SET status = 'refunded' WHERE id = ?`,
      [record.payment_id],
    );

    if (record.booking_id) {
      await connection.query(
        `UPDATE bookings SET status = 'refunded', updated_at = NOW() WHERE id = ?`,
        [record.booking_id],
      );
    }

    if (!wasAlreadyRefunded && record.trip_id) {
      const seatsToRestore = Math.max(1, Number(record.seats_count) || 1);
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
  } catch (err) {
    if (inTransaction) {
      try {
        await connection.rollback();
      } catch {
        // Ignorer l'erreur de rollback
      }
    }
    throw err;
  } finally {
    connection.release();
  }
}

export async function handleStripeWebhook(req, res) {
  const { stripe, webhookSecret } = getStripeContext();

  if (!stripe || !webhookSecret) {
    return res
      .status(500)
      .json({ error: "Stripe o STRIPE_WEBHOOK_SECRET no configurados" });
  }

  const sig = req.headers["stripe-signature"];
  if (!sig) {
    return res.status(400).json({ error: "Falta cabecera stripe-signature" });
  }

  let event;
  try {
    const rawBody = req.rawBody || req.body;
    event = stripe.webhooks.constructEvent(rawBody, sig, webhookSecret);
  } catch (err) {
    console.error("Firma de webhook Stripe inválida:", err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  try {
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded":
        await handleCheckoutSessionCompleted(event.data.object);
        break;
      case "charge.refunded":
        await handleChargeRefunded(event.data.object);
        break;
      default:
        break;
    }

    return res.json({ received: true, type: event.type });
  } catch (err) {
    console.error(`Error procesando webhook ${event.type}:`, err);
    return res
      .status(500)
      .json({ error: "Error interno al procesar el webhook" });
  }
}
