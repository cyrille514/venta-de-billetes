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

  return (
    <article className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase ${
              trip.transport_type === "train"
                ? "bg-sky-100 text-sky-800"
                : "bg-amber-100 text-amber-800"
            }`}
          >
            {trip.transport_type === "train" ? "Tren" : "Bus"}
          </span>
          <span className="text-sm font-medium text-slate-600">
            {trip.operator_name}
          </span>
        </div>
        <h3 className="text-lg font-bold text-slate-900">
          {trip.origin} → {trip.destination}
        </h3>
        <p className="text-sm text-slate-500">
          Salida: <strong>{departure}</strong> · Llegada:{" "}
          <strong>{arrival}</strong> · Plazas: {trip.available_seats}
        </p>
      </div>

      <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
        <span className="text-2xl font-extrabold text-slate-900">
          {price} €
        </span>
        <button
          onClick={() => onSelect(trip)}
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
        >
          Reservar
        </button>
      </div>
    </article>
  );
}
