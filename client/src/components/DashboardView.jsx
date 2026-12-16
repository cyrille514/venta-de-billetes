// client/src/components/DashboardView.jsx
const STATUS_CONFIG = {
  confirmed: {
    label: "confirmed",
    classes:
      "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20",
  },
  refunded: {
    label: "refunded",
    classes: "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-600/20",
  },
  pending: {
    label: "pending",
    classes: "bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-500/20",
  },
};

export default function DashboardView({
  stats = {},
  bookings = [],
  onRefund,
  refundingId,
}) {
  const formatEUR = (val) => `${Number(val || 0).toFixed(2)} €`;

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      {/* KPIs */}
      <section
        aria-label="Métricas principales"
        className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4"
      >
        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <p className="text-xs font-medium text-slate-500">
            Ingresos netos (30d)
          </p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
            {formatEUR(stats.netRevenue30d)}
          </p>
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <p className="text-xs font-medium text-slate-500">
            Billetes vendidos
          </p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
            {stats.ticketsSold ?? 0}
          </p>
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <p className="text-xs font-medium text-slate-500">Reembolsos</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
            {formatEUR(stats.totalRefunds)}
          </p>
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <p className="text-xs font-medium text-slate-500">
            Tren vs Bus (billetes)
          </p>
          <p className="mt-2 text-lg font-bold tracking-tight text-slate-900 tabular-nums sm:text-xl">
            Tren: {stats.trainCount ?? 0}{" "}
            <span className="text-slate-300">·</span> Bus: {stats.busCount ?? 0}
          </p>
        </article>
      </section>

      {/* Contenedor de reservas */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-4 sm:px-6">
          <div>
            <h2 className="text-base font-semibold tracking-tight text-slate-900">
              Reservas recientes y reembolsos
            </h2>
            <p className="text-xs text-slate-500">
              Historial operativo sincronizado con Stripe
            </p>
          </div>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 tabular-nums">
            {bookings.length} reservas
          </span>
        </div>

        {/* Vista Móvil (< 768px): Tarjetas apiladas sin desbordamiento */}
        <div className="divide-y divide-slate-200 md:hidden">
          {bookings.length === 0 ? (
            <p className="p-6 text-center text-sm text-slate-500">
              No hay reservas registradas.
            </p>
          ) : (
            bookings.map((booking) => {
              const status = STATUS_CONFIG[booking.status] || {
                label: booking.status,
                classes: STATUS_CONFIG.pending.classes,
              };
              const canRefund = booking.status === "confirmed";

              return (
                <div
                  key={booking.id || booking.locator}
                  className="space-y-3 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <code className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-900 tabular-nums">
                      {booking.locator}
                    </code>
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${status.classes}`}
                    >
                      {status.label}
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {booking.passenger_name}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {booking.origin} → {booking.destination}
                      </p>
                    </div>
                    <span className="shrink-0 text-sm font-bold text-slate-900 tabular-nums">
                      {formatEUR(booking.amount)}
                    </span>
                  </div>

                  {canRefund && (
                    <button
                      type="button"
                      disabled={refundingId === booking.id}
                      onClick={() => onRefund(booking)}
                      className="inline-flex h-10 w-full items-center justify-center rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
                    >
                      {refundingId === booking.id
                        ? "Procesando..."
                        : "Reembolsar billete"}
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Vista Tablet y Escritorio (>= 768px): Tabla estructurada */}
        <div className="hidden md:block">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-6 py-3.5">Localizador</th>
                <th className="px-4 py-3.5">Pasajero</th>
                <th className="px-4 py-3.5">Trayecto</th>
                <th className="px-4 py-3.5 text-right">Importe</th>
                <th className="px-4 py-3.5">Estado</th>
                <th className="px-6 py-3.5 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {bookings.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-8 text-center text-sm text-slate-500"
                  >
                    No hay reservas registradas.
                  </td>
                </tr>
              ) : (
                bookings.map((booking) => {
                  const status = STATUS_CONFIG[booking.status] || {
                    label: booking.status,
                    classes: STATUS_CONFIG.pending.classes,
                  };
                  const canRefund = booking.status === "confirmed";

                  return (
                    <tr
                      key={booking.id || booking.locator}
                      className="hover:bg-slate-50/70"
                    >
                      <td className="px-6 py-4">
                        <code className="rounded bg-slate-100 px-2 py-1 font-mono text-xs font-semibold text-slate-900 tabular-nums">
                          {booking.locator}
                        </code>
                      </td>
                      <td className="px-4 py-4 font-medium text-slate-900">
                        {booking.passenger_name}
                      </td>
                      <td className="px-4 py-4 text-slate-600">
                        {booking.origin} → {booking.destination}
                      </td>
                      <td className="px-4 py-4 text-right font-semibold text-slate-900 tabular-nums">
                        {formatEUR(booking.amount)}
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${status.classes}`}
                        >
                          {status.label}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        {canRefund ? (
                          <button
                            type="button"
                            disabled={refundingId === booking.id}
                            onClick={() => onRefund(booking)}
                            className="inline-flex h-8 items-center justify-center rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
                          >
                            {refundingId === booking.id
                              ? "Procesando..."
                              : "Reembolsar"}
                          </button>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
