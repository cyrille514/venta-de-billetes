// server/src/services/dashboard.service.js
import { pool } from "../config/db.js";

export async function getDashboardSummary({ days = 30 } = {}) {
  const periodDays = Math.min(Math.max(Number(days) || 30, 1), 365);

  const [[grossRows], [refundRows], [ticketsRows], [breakdownRows]] =
    await Promise.all([
      pool.execute(
        `SELECT COALESCE(SUM(amount_cents), 0) AS gross_cents,
                COUNT(*) AS successful_payments
         FROM payments
         WHERE status IN ('succeeded', 'partially_refunded', 'refunded')
           AND COALESCE(paid_at, created_at) >= DATE_SUB(NOW(), INTERVAL ? DAY)`,
        [periodDays],
      ),
      pool.execute(
        `SELECT COALESCE(SUM(amount_cents), 0) AS refunded_cents,
                COUNT(*) AS refunded_count
         FROM payments
         WHERE status = 'refunded'
           AND COALESCE(paid_at, created_at) >= DATE_SUB(NOW(), INTERVAL ? DAY)`,
        [periodDays],
      ),
      pool.execute(
        `SELECT COUNT(*) AS confirmed_bookings,
                COALESCE(SUM(seats_count), 0) AS tickets_sold
         FROM bookings
         WHERE status = 'confirmed'
           AND created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)`,
        [periodDays],
      ),
      pool.execute(
        `SELECT t.transport_type,
                COALESCE(SUM(CASE WHEN b.status = 'confirmed' THEN b.seats_count ELSE 0 END), 0) AS tickets_sold,
                COALESCE(SUM(CASE WHEN b.status = 'confirmed' THEN b.total_amount_cents ELSE 0 END), 0) AS gross_cents
         FROM trips t
         LEFT JOIN bookings b
           ON b.trip_id = t.id
          AND b.created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
         GROUP BY t.transport_type`,
        [periodDays],
      ),
    ]);

  const grossRevenueCents = Number(grossRows[0]?.gross_cents || 0);
  const refundedCents = Number(refundRows[0]?.refunded_cents || 0);
  const netRevenueCents = Math.max(0, grossRevenueCents - refundedCents);

  const byTransport = {
    train: { ticketsSold: 0, grossCents: 0 },
    bus: { ticketsSold: 0, grossCents: 0 },
  };

  for (const row of breakdownRows) {
    if (row.transport_type === "train" || row.transport_type === "bus") {
      byTransport[row.transport_type] = {
        ticketsSold: Number(row.tickets_sold || 0),
        grossCents: Number(row.gross_cents || 0),
      };
    }
  }

  return {
    periodDays,
    kpis: {
      netRevenueCents,
      grossRevenueCents,
      refundedCents,
      refundedCount: Number(refundRows[0]?.refunded_count || 0),
      ticketsSold: Number(ticketsRows[0]?.tickets_sold || 0),
      confirmedBookings: Number(ticketsRows[0]?.confirmed_bookings || 0),
      successfulPayments: Number(grossRows[0]?.successful_payments || 0),
    },
    breakdownByTransport: byTransport,
  };
}
