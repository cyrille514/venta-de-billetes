import { useState } from "react";
import Card from "./ui/Card";
import Button from "./ui/Button";
import { Badge, AlertBanner } from "./ui/Feedback";
import { Icon } from "./ui/Icon";

const INPUT_CLASS =
  "h-10 w-full min-w-0 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20";

function formatPrice(cents) {
  if (typeof cents !== "number") return "0.00 €";
  return `${(cents / 100).toFixed(2)} €`;
}

export default function BookingForm({
  trip,
  onSubmitBooking,
  onStartCheckout,
  onCancel,
  loading = false,
  error = "",
}) {
  const [passengerName, setPassengerName] = useState("");
  const [passengerEmail, setPassengerEmail] = useState("");
  const [seats, setSeats] = useState(1);

  if (!trip) return null;

  const isTrain = trip.transport_type === "train";
  const maxSeats = Math.max(1, Number(trip.available_seats ?? 1));
  const unitPriceCents = Number(trip.price_cents ?? 0);
  const totalPriceCents = unitPriceCents * Number(seats || 1);

  function buildPayload() {
    return {
      tripId: trip.id,
      passengerName: passengerName.trim(),
      passengerEmail: passengerEmail.trim(),
      seats: Number(seats),
    };
  }

  function handleDirectSubmit(event) {
    event.preventDefault();
    if (typeof onSubmitBooking === "function") {
      onSubmitBooking(buildPayload());
    }
  }

  function handleOnlinePay() {
    if (typeof onStartCheckout === "function") {
      onStartCheckout(buildPayload());
    }
  }

  return (
    <Card
      title="Completar reserva"
      subtitle="Introduce los datos del pasajero y elige el método de confirmación"
      badge={
        <Badge tone={isTrain ? "info" : "neutral"}>
          <Icon
            name={isTrain ? "train" : "bus"}
            className="mr-1.5 h-3.5 w-3.5 shrink-0"
          />
          {isTrain ? "Tren" : "Bus"}
        </Badge>
      }
      actions={
        onCancel && (
          <Button variant="ghost" size="sm" onClick={onCancel}>
            Cambiar trayecto
          </Button>
        )
      }
    >
      <form onSubmit={handleDirectSubmit} className="space-y-5">
        <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500">
              {trip.operator_name}
            </p>
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-sm font-semibold text-slate-900">
              <span className="truncate">{trip.origin}</span>
              <Icon
                name="arrow-right"
                className="h-3.5 w-3.5 shrink-0 text-slate-400"
              />
              <span className="truncate">{trip.destination}</span>
            </div>
          </div>

          <div className="shrink-0 text-left sm:text-right">
            <p className="text-xs text-slate-500">Total estimado</p>
            <p className="text-lg font-bold text-slate-900 tabular-nums">
              {formatPrice(totalPriceCents)}
            </p>
          </div>
        </div>

        <AlertBanner message={error} tone="danger" />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="min-w-0">
            <label
              htmlFor="booking-name"
              className="mb-1.5 block text-xs font-medium text-slate-700"
            >
              Nombre completo
            </label>
            <input
              id="booking-name"
              type="text"
              required
              value={passengerName}
              onChange={(e) => setPassengerName(e.target.value)}
              placeholder="Ej. Ana García"
              className={INPUT_CLASS}
            />
          </div>

          <div className="min-w-0">
            <label
              htmlFor="booking-email"
              className="mb-1.5 block text-xs font-medium text-slate-700"
            >
              Correo electrónico
            </label>
            <input
              id="booking-email"
              type="email"
              required
              value={passengerEmail}
              onChange={(e) => setPassengerEmail(e.target.value)}
              placeholder="pasajero@correo.com"
              className={INPUT_CLASS}
            />
          </div>

          <div className="min-w-0">
            <label
              htmlFor="booking-seats"
              className="mb-1.5 block text-xs font-medium text-slate-700"
            >
              Plazas (máx. {maxSeats})
            </label>
            <input
              id="booking-seats"
              type="number"
              min={1}
              max={maxSeats}
              required
              value={seats}
              onChange={(e) => setSeats(e.target.value)}
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </div>
        </div>

        <div className="flex flex-col-reverse gap-2.5 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-end">
          {onSubmitBooking && (
            <Button
              type="submit"
              variant="secondary"
              size="md"
              loading={loading}
              className="w-full sm:w-auto"
            >
              Reservar sin pago online
            </Button>
          )}
          {onStartCheckout && (
            <Button
              type="button"
              variant="primary"
              size="md"
              loading={loading}
              disabled={!passengerName.trim() || !passengerEmail.trim()}
              onClick={handleOnlinePay}
              className="w-full sm:w-auto"
            >
              Pagar con tarjeta ({formatPrice(totalPriceCents)})
            </Button>
          )}
        </div>
      </form>
    </Card>
  );
}
