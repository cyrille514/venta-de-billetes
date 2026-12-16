// client/src/components/SearchForm.jsx
import { useState } from "react";

export function SearchForm({ onSearch }) {
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [type, setType] = useState("all");

  const handleSubmit = (e) => {
    e.preventDefault();
    onSearch({ origin, destination, type });
  };

  return (
    <section
      aria-label="Buscador de trayectos"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6"
    >
      <div className="mb-4">
        <h2 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
          Buscar trayectos
        </h2>
        <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
          Filtra por origen, destino y tipo de transporte disponible
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-[1.2fr_1.2fr_1fr_auto] lg:items-end"
      >
        <div className="min-w-0 space-y-1.5">
          <label
            htmlFor="search-origin"
            className="block text-xs font-medium text-slate-600"
          >
            Origen
          </label>
          <input
            id="search-origin"
            type="text"
            placeholder="Ej. Barcelona"
            value={origin}
            onChange={(e) => setOrigin(e.target.value)}
            className="h-11 w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15"
          />
        </div>

        <div className="min-w-0 space-y-1.5">
          <label
            htmlFor="search-destination"
            className="block text-xs font-medium text-slate-600"
          >
            Destino
          </label>
          <input
            id="search-destination"
            type="text"
            placeholder="Ej. Madrid"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            className="h-11 w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15"
          />
        </div>

        <div className="min-w-0 space-y-1.5">
          <label
            htmlFor="search-type"
            className="block text-xs font-medium text-slate-600"
          >
            Transporte
          </label>
          <select
            id="search-type"
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="h-11 w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15"
          >
            <option value="all">Tren y Bus</option>
            <option value="train">Solo Tren</option>
            <option value="bus">Solo Bus</option>
          </select>
        </div>

        <button
          type="submit"
          className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-indigo-600 px-6 text-sm font-semibold text-white transition hover:bg-indigo-700 lg:w-auto"
        >
          Buscar billetes
        </button>
      </form>
    </section>
  );
}
