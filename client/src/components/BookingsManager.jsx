import Card from "./ui/Card";
import Button from "./ui/Button";
import { Badge, AlertBanner } from "./ui/Feedback";

function formatPrice(cents) {
  if (typeof cents !== "number") return "--";
  return `${(cents / 100).toFixed(2)} €`;
}

function getStatusMeta(status) {
  const normalized = String(status || "").toLowerCase();
  if (normalized === "refunded" || normalized === "reembolsado") {
    return { label: "Reembolsado", tone: "warning", canRefund: false };
  }
  if (normalized === "cancelled" || normalized === "cancelado") {
    return { label: "Cancelado", tone: "danger", canRefund: false };
  }
  if (normalized === "paid" || normalized === "pagado") {
    return { label: "Pagado", tone: "success", canRefund: true };
  }
  return { label: status || "Confirmado", tone: "info", canRefund: true };
}

export default function BookingsManager({
  bookings = [],
  onRefund,
  onRefresh,
  refundingId = null,
  loading = false,
  error = "",
}) {
  return (
    <Card
      title="Reservas y reembolsos"
      subtitle="Consulta los billetes emitidos y gestiona devoluciones con Stripe"
      badge={
        <Badge tone="neutral" className="tabular-nums">
          {bookings.length} registros
        </Badge>
      }
      actions={
        onRefresh && (
          <Button
            variant="secondary"
            size="sm"
            loading={loading}
            onClick={onRefresh}
          >
            Actualizar
          </Button>
        )
      }
    >
      <div className="space-y-4">
        <AlertBanner message={error} tone="danger" />

        {bookings.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center text-sm text-slate-500">
            No hay reservas registradas todavía.
          </p>
        ) : (
          <>
            {/* Vista móvil (< md): tarjetas compactas sin desbordamiento */}
            <div className="space-y-3 md:hidden">
              {bookings.map((booking) => {
                const statusMeta = getStatusMeta(booking.status);
                const isRefunding = refundingId === booking.id;

                return (
                  <div
                    key={booking.id}
                    className="min-w-0 space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {booking.passenger_name}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {booking.passenger_email}
                        </p>
                      </div>
                      <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 tabular-nums">
                      <span>
                        Reserva{" "}
                        <strong className="font-mono text-slate-900">
                          #{booking.id}
                        </strong>{" "}
                        · {booking.seats} plaza(s)
                      </span>
                      <span className="text-sm font-bold text-slate-900">
                        {formatPrice(
                          booking.total_price_cents ?? booking.amount_cents,
                        )}
                      </span>
                    </div>

                    {onRefund && statusMeta.canRefund && (
                      <Button
                        variant="danger"
                        size="sm"
                        fullWidth
                        loading={isRefunding}
                        onClick={() => onRefund(booking.id)}
                      >
                        Reembolsar billete
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Vista escritorio (>= md): tabla alineada */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3 pr-4">ID</th>
                    <th className="py-3 pr-4">Pasajero</th>
                    <th className="py-3 pr-4">Plazas</th>
                    <th className="py-3 pr-4">Importe</th>
                    <th className="py-3 pr-4">Estado</th>
                    <th className="py-3 text-right">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bookings.map((booking) => {
                    const statusMeta = getStatusMeta(booking.status);
                    const isRefunding = refundingId === booking.id;

                    return (
                      <tr key={booking.id} className="hover:bg-slate-50/70">
                        <td className="py-3 pr-4 font-mono text-xs text-slate-600 tabular-nums">
                          #{booking.id}
                        </td>
                        <td className="py-3 pr-4">
                          <div className="font-medium text-slate-900">
                            {booking.passenger_name}
                          </div>
                          <div className="text-xs text-slate-500">
                            {booking.passenger_email}
                          </div>
                        </td>
                        <td className="py-3 pr-4 text-slate-700 tabular-nums">
                          {booking.seats}
                        </td>
                        <td className="py-3 pr-4 font-semibold text-slate-900 tabular-nums">
                          {formatPrice(
                            booking.total_price_cents ?? booking.amount_cents,
                          )}
                        </td>
                        <td className="py-3 pr-4">
                          <Badge tone={statusMeta.tone}>
                            {statusMeta.label}
                          </Badge>
                        </td>
                        <td className="py-3 text-right">
                          {onRefund && statusMeta.canRefund ? (
                            <Button
                              variant="danger"
                              size="sm"
                              loading={isRefunding}
                              onClick={() => onRefund(booking.id)}
                            >
                              Reembolsar
                            </Button>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </Card>
  );
}
