// client/src/components/SearchSection.jsx
export default function SearchSection({
  filters,
  onChangeFilter,
  onSearch,
  trips = [],
  onSelectTrip,
  loading,
  error,
  onRetry,
}) {
  const handleSubmit = (e) => {
    e.preventDefault();
    onSearch();
  };

  return (
    <section className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      {/* Tarjeta de búsqueda */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="mb-5">
          <h2 className="text-base font-semibold tracking-tight text-slate-900 sm:text-lg">
            Buscar trayectos disponibles
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Filtra por origen, destino y tipo de transporte para emitir tu
            billete.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-[1.2fr_1.2fr_1fr_auto] lg:items-end"
        >
          <div className="min-w-0 space-y-1.5">
            <label
              htmlFor="origin"
              className="block text-xs font-medium text-slate-600"
            >
              Origen
            </label>
            <input
              id="origin"
              type="text"
              placeholder="Ej. Madrid"
              value={filters.origin}
              onChange={(e) => onChangeFilter("origin", e.target.value)}
              className="h-11 w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15"
            />
          </div>

          <div className="min-w-0 space-y-1.5">
            <label
              htmlFor="destination"
              className="block text-xs font-medium text-slate-600"
            >
              Destino
            </label>
            <input
              id="destination"
              type="text"
              placeholder="Ej. Lisboa"
              value={filters.destination}
              onChange={(e) => onChangeFilter("destination", e.target.value)}
              className="h-11 w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15"
            />
          </div>

          <div className="min-w-0 space-y-1.5">
            <label
              htmlFor="transportType"
              className="block text-xs font-medium text-slate-600"
            >
              Transporte
            </label>
            <select
              id="transportType"
              value={filters.transportType}
              onChange={(e) => onChangeFilter("transportType", e.target.value)}
              className="h-11 w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15"
            >
              <option value="all">Tren y Bus</option>
              <option value="train">Solo Tren</option>
              <option value="bus">Solo Bus</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-indigo-600 px-6 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 lg:w-auto"
          >
            {loading ? "Buscando..." : "Buscar billetes"}
          </button>
        </form>
      </div>

      {/* Alerta de error limpia */}
      {error && (
        <div
          role="alert"
          className="flex flex-col justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900 sm:flex-row sm:items-center"
        >
          <div>
            <p className="font-semibold">Error al cargar los trayectos</p>
            <p className="mt-0.5 text-red-700">{error}</p>
          </div>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex h-10 shrink-0 items-center justify-center rounded-lg border border-red-200 bg-white px-4 text-sm font-medium text-red-800 transition hover:bg-red-100/50"
            >
              Reintentar
            </button>
          )}
        </div>
      )}

      {/* Listado de trayectos disponibles */}
      {trips.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-700">
              Trayectos encontrados ({trips.length})
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-3">
            {trips.map((trip) => {
              const soldOut = Number(trip.available_seats) <= 0;
              return (
                <article
                  key={trip.id}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 transition hover:border-slate-300 sm:flex-row sm:items-center sm:px-5"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-slate-700">
                        {trip.type === "train" ? "Tren" : "Bus"}
                      </span>
                      <span className="text-xs text-slate-500 tabular-nums">
                        {trip.departure_time}
                      </span>
                      <span className="text-xs text-slate-400">·</span>
                      <span className="text-xs font-medium text-slate-600 tabular-nums">
                        {trip.available_seats} plazas libres
                      </span>
                    </div>

                    <p className="truncate text-base font-semibold text-slate-900">
                      {trip.origin} <span className="text-slate-400">→</span>{" "}
                      {trip.destination}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-3 sm:justify-end sm:border-t-0 sm:pt-0">
                    <div className="text-left sm:text-right">
                      <span className="block text-xs text-slate-500">
                        Precio / billete
                      </span>
                      <strong className="text-lg font-bold text-slate-900 tabular-nums">
                        {Number(trip.price).toFixed(2)} €
                      </strong>
                    </div>

                    <button
                      type="button"
                      disabled={soldOut}
                      onClick={() => onSelectTrip?.(trip)}
                      className="inline-flex h-10 shrink-0 items-center justify-center rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
                    >
                      {soldOut ? "Agotado" : "Seleccionar"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
