// client/src/components/TripCard.jsx
export function TripCard({ trip, onSelect }) {
  const price = (trip.price_cents / 100).toFixed(2);
  const departure = new Date(trip.departure_at).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
  const arrival = new Date(trip.arrival_at).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
  const availableSeats = Number(trip.available_seats ?? 0);
  const isSoldOut = availableSeats <= 0;

  return (
    <article className="group flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs transition hover:border-slate-300 sm:flex-row sm:items-center sm:px-6">
      {/* Información principal del trayecto */}
      <div className="min-w-0 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold uppercase tracking-wide ${
              trip.transport_type === "train"
                ? "bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-600/20"
                : "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-600/20"
            }`}
          >
            {trip.transport_type === "train" ? "Tren" : "Bus"}
          </span>
          <span className="truncate text-xs font-medium text-slate-600 sm:text-sm">
            {trip.operator_name}
          </span>
          <span className="text-slate-300" aria-hidden="true">
            ·
          </span>
          <span
            className={`text-xs font-medium tabular-nums ${
              isSoldOut
                ? "text-rose-600"
                : availableSeats <= 5
                  ? "text-amber-700"
                  : "text-slate-500"
            }`}
          >
            {isSoldOut
              ? "Sin plazas"
              : `${availableSeats} ${availableSeats === 1 ? "plaza libre" : "plazas libres"}`}
          </span>
        </div>

        <h3 className="truncate text-base font-bold tracking-tight text-slate-900 sm:text-lg">
          {trip.origin}{" "}
          <span className="font-normal text-slate-400" aria-hidden="true">
            →
          </span>{" "}
          {trip.destination}
        </h3>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 tabular-nums sm:text-sm">
          <span>
            Salida:{" "}
            <strong className="font-semibold text-slate-700">
              {departure}
            </strong>
          </span>
          <span className="text-slate-300" aria-hidden="true">
            ·
          </span>
          <span>
            Llegada:{" "}
            <strong className="font-semibold text-slate-700">{arrival}</strong>
          </span>
        </div>
      </div>

      {/* Precio y botón de acción */}
      <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-3.5 sm:shrink-0 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
        <div className="text-left sm:text-right">
          <span className="block text-[11px] font-medium uppercase tracking-wider text-slate-400">
            Por pasajero
          </span>
          <span className="text-xl font-bold tracking-tight text-slate-900 tabular-nums sm:text-2xl">
            {price} €
          </span>
        </div>

        <button
          type="button"
          disabled={isSoldOut}
          onClick={() => onSelect(trip)}
          className="inline-flex h-10 shrink-0 items-center justify-center rounded-lg bg-slate-900 px-5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
        >
          {isSoldOut ? "Agotado" : "Reservar"}
        </button>
      </div>
    </article>
  );
}
