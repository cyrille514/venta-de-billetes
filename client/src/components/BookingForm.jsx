import { useEffect, useState } from "react";
import Card from "./ui/Card";
import Button from "./ui/Button";
import { Badge, AlertBanner } from "./ui/Feedback";
import { Icon } from "./ui/Icon";

const CHECKED_BAG_FEE_CENTS = 1500;
const MINOR_DISCOUNT_RATIO = 0.75;
const INFANT_SEAT_RATIO = 0.5;
const MAX_PASSENGERS = 10;

const INPUT_CLASS =
  "h-10 w-full min-w-0 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20";

function formatPrice(cents) {
  if (typeof cents !== "number" || Number.isNaN(cents)) return "0.00 €";
  return `${(cents / 100).toFixed(2)} €`;
}

function clampInt(value, min, max) {
  const num = Number(value);
  if (!Number.isFinite(num)) return min;
  return Math.min(max, Math.max(min, Math.trunc(num)));
}

export default function BookingForm({
  trip,
  trips = [],
  onSubmitBooking,
  onStartCheckout,
  onCancel,
  loading = false,
  error = "",
}) {
  const [passengerName, setPassengerName] = useState("");
  const [passengerEmail, setPassengerEmail] = useState("");
  const [adults, setAdults] = useState(1);
  const [minors, setMinors] = useState(0);
  const [infants, setInfants] = useState(0);
  const [infantNeedsSeat, setInfantNeedsSeat] = useState(false);
  const [cabinBags, setCabinBags] = useState(0);
  const [checkedBags, setCheckedBags] = useState(0);
  const [extraSegmentIds, setExtraSegmentIds] = useState([]);
  const [localError, setLocalError] = useState("");

  useEffect(() => {
    setExtraSegmentIds([]);
    setLocalError("");
  }, [trip?.id]);

  if (!trip) return null;

  const isTrain = trip.transport_type === "train";
  const safeAdults = clampInt(adults, 0, MAX_PASSENGERS);
  const safeMinors = clampInt(minors, 0, MAX_PASSENGERS);
  const safeInfants = clampInt(infants, 0, MAX_PASSENGERS);
  const totalPassengers = safeAdults + safeMinors + safeInfants;
  const seatsPerSegment = Math.max(
    1,
    safeAdults + safeMinors + (infantNeedsSeat ? safeInfants : 0),
  );

  const safeCabinBags = clampInt(cabinBags, 0, 20);
  const safeCheckedBags = clampInt(checkedBags, 0, 20);

  const extraTrips = extraSegmentIds
    .map((id) => trips.find((t) => Number(t.id) === Number(id)))
    .filter(Boolean);

  const selectedTrips = [trip, ...extraTrips];

  const maxSeats = selectedTrips.reduce((minAvail, currentTrip) => {
    const avail = Math.max(1, Number(currentTrip.available_seats ?? 1));
    return Math.min(minAvail, avail);
  }, Number.POSITIVE_INFINITY);

  const segmentsTotalCents = selectedTrips.reduce((sum, currentTrip) => {
    const unitPrice = Number(currentTrip.price_cents ?? 0);
    const adultCost = safeAdults * unitPrice;
    const minorCost = Math.round(safeMinors * unitPrice * MINOR_DISCOUNT_RATIO);
    const infantCost = infantNeedsSeat
      ? Math.round(safeInfants * unitPrice * INFANT_SEAT_RATIO)
      : 0;
    return sum + adultCost + minorCost + infantCost;
  }, 0);

  const baggageFeeCents = safeCheckedBags * CHECKED_BAG_FEE_CENTS;
  const totalPriceCents = segmentsTotalCents + baggageFeeCents;

  const segmentIds = [
    Number(trip.id),
    ...extraSegmentIds
      .map((id) => Number(id))
      .filter((id) => Number.isInteger(id) && id > 0),
  ];

  const segmentsPayload = segmentIds.map((tripId, index) => ({
    tripId,
    segmentOrder: index + 1,
  }));

  function validateForm() {
    if (!passengerName.trim() || !passengerEmail.trim()) {
      setLocalError("Completa el nombre y correo del pasajero.");
      return false;
    }
    if (totalPassengers < 1) {
      setLocalError("Selecciona al menos un pasajero.");
      return false;
    }
    if ((safeMinors > 0 || safeInfants > 0) && safeAdults < 1) {
      setLocalError(
        "Los menores o bebés deben viajar acompañados de al menos un adulto.",
      );
      return false;
    }
    if (seatsPerSegment > maxSeats) {
      setLocalError(
        `Solo hay ${maxSeats} plaza(s) disponible(s) en todos los tramos seleccionados.`,
      );
      return false;
    }
    setLocalError("");
    return true;
  }

  function buildPayload() {
    return {
      tripId: trip.id,
      segments: segmentsPayload,
      passengerName: passengerName.trim(),
      passengerEmail: passengerEmail.trim(),
      seats: seatsPerSegment,
      seatsCount: seatsPerSegment,
      passengers: {
        adults: safeAdults,
        minors: safeMinors,
        infants: safeInfants,
      },
      infantNeedsSeat,
      baggage: {
        cabin: safeCabinBags,
        checked: safeCheckedBags,
      },
      totalAmountCents: totalPriceCents,
    };
  }

  function handleDirectSubmit(event) {
    event.preventDefault();
    if (!validateForm()) return;
    if (typeof onSubmitBooking === "function") {
      onSubmitBooking(buildPayload());
    }
  }

  function handleOnlinePay() {
    if (!validateForm()) return;
    if (typeof onStartCheckout === "function") {
      onStartCheckout(buildPayload());
    }
  }

  function handleAddSegment() {
    setExtraSegmentIds((prev) => [...prev, ""]);
  }

  function handleChangeSegment(index, value) {
    setExtraSegmentIds((prev) =>
      prev.map((item, idx) => (idx === index ? value : item)),
    );
  }

  function handleRemoveSegment(index) {
    setExtraSegmentIds((prev) => prev.filter((_, idx) => idx !== index));
  }

  const displayedError = localError || error;

  return (
    <Card
      title="Completar reserva"
      subtitle="Indica pasajeros, equipaje, destinos y elige el método de confirmación"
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
          <div className="min-w-0 space-y-1">
            <p className="text-xs font-medium text-slate-500">
              {trip.operator_name} · Asientos asignados automáticamente
            </p>
            {selectedTrips.map((item, idx) => (
              <div
                key={`${item.id}-${idx}`}
                className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-slate-900"
              >
                <span className="text-xs font-medium text-slate-500">
                  Tramo {idx + 1}:
                </span>
                <span className="truncate">{item.origin}</span>
                <Icon
                  name="arrow-right"
                  className="h-3.5 w-3.5 shrink-0 text-slate-400"
                />
                <span className="truncate">{item.destination}</span>
              </div>
            ))}
          </div>

          <div className="shrink-0 text-left sm:text-right">
            <p className="text-xs text-slate-500">Total estimado</p>
            <p className="text-lg font-bold text-slate-900 tabular-nums">
              {formatPrice(totalPriceCents)}
            </p>
            <p className="text-[11px] text-slate-500 tabular-nums">
              {seatsPerSegment} plaza(s)/tramo · Equipaje{" "}
              {formatPrice(baggageFeeCents)}
            </p>
          </div>
        </div>

        <AlertBanner message={displayedError} tone="danger" />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
        </div>

        <div className="space-y-3 rounded-xl border border-slate-200 p-3.5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-800">
              Pasajeros (máx. {maxSeats} plazas/tramo)
            </p>
            <span className="text-xs text-slate-500 tabular-nums">
              Total: {totalPassengers}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="min-w-0">
              <label
                htmlFor="booking-adults"
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                Adultos
              </label>
              <input
                id="booking-adults"
                type="number"
                min={0}
                max={MAX_PASSENGERS}
                value={safeAdults}
                onChange={(e) =>
                  setAdults(clampInt(e.target.value, 0, MAX_PASSENGERS))
                }
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>

            <div className="min-w-0">
              <label
                htmlFor="booking-minors"
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                Menores (-25 %)
              </label>
              <input
                id="booking-minors"
                type="number"
                min={0}
                max={MAX_PASSENGERS}
                value={safeMinors}
                onChange={(e) =>
                  setMinors(clampInt(e.target.value, 0, MAX_PASSENGERS))
                }
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>

            <div className="min-w-0">
              <label
                htmlFor="booking-infants"
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                Bebés
              </label>
              <input
                id="booking-infants"
                type="number"
                min={0}
                max={MAX_PASSENGERS}
                value={safeInfants}
                onChange={(e) =>
                  setInfants(clampInt(e.target.value, 0, MAX_PASSENGERS))
                }
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>
          </div>

          {safeInfants > 0 && (
            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={infantNeedsSeat}
                onChange={(e) => setInfantNeedsSeat(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              Solicitar asiento propio para bebé (-50 %)
            </label>
          )}
        </div>

        <div className="space-y-3 rounded-xl border border-slate-200 p-3.5">
          <p className="text-xs font-semibold text-slate-800">Equipaje</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="min-w-0">
              <label
                htmlFor="booking-cabin-bags"
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                Equipaje de mano
              </label>
              <input
                id="booking-cabin-bags"
                type="number"
                min={0}
                max={20}
                value={safeCabinBags}
                onChange={(e) => setCabinBags(clampInt(e.target.value, 0, 20))}
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>

            <div className="min-w-0">
              <label
                htmlFor="booking-checked-bags"
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                Maletas facturadas ({formatPrice(CHECKED_BAG_FEE_CENTS)}/ud)
              </label>
              <input
                id="booking-checked-bags"
                type="number"
                min={0}
                max={20}
                value={safeCheckedBags}
                onChange={(e) =>
                  setCheckedBags(clampInt(e.target.value, 0, 20))
                }
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>
          </div>
        </div>

        {trips.length > 0 && (
          <div className="space-y-3 rounded-xl border border-slate-200 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-800">
                Destinos adicionales (multi-tramo)
              </p>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleAddSegment}
              >
                + Añadir destino
              </Button>
            </div>

            {extraSegmentIds.map((segmentId, index) => (
              <div
                key={`seg-${index}`}
                className="flex flex-col gap-2 sm:flex-row sm:items-center"
              >
                <select
                  value={segmentId}
                  onChange={(e) => handleChangeSegment(index, e.target.value)}
                  className={`${INPUT_CLASS} flex-1`}
                >
                  <option value="">Selecciona siguiente trayecto...</option>
                  {trips.map((candidate) => (
                    <option key={candidate.id} value={candidate.id}>
                      {candidate.origin} → {candidate.destination} (
                      {formatPrice(Number(candidate.price_cents ?? 0))}, disp.{" "}
                      {candidate.available_seats})
                    </option>
                  ))}
                </select>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => handleRemoveSegment(index)}
                  className="shrink-0"
                >
                  Quitar
                </Button>
              </div>
            ))}
          </div>
        )}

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
