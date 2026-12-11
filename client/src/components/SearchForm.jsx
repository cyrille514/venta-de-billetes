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
    <form
      onSubmit={handleSubmit}
      className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-4"
    >
      <input
        type="text"
        placeholder="Origen (ej. Barcelona)"
        value={origin}
        onChange={(e) => setOrigin(e.target.value)}
        className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
      />
      <input
        type="text"
        placeholder="Destino (ej. Madrid)"
        value={destination}
        onChange={(e) => setDestination(e.target.value)}
        className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
      />
      <select
        value={type}
        onChange={(e) => setType(e.target.value)}
        className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
      >
        <option value="all">Tren y Bus</option>
        <option value="train">Solo Tren</option>
        <option value="bus">Solo Bus</option>
      </select>
      <button
        type="submit"
        className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
      >
        Buscar billetes
      </button>
    </form>
  );
}
