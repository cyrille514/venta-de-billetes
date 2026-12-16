import { useState } from "react";
import Card from "./ui/Card";
import Button from "./ui/Button";
import { Field, INPUT_CLASS } from "./ui/Field";

export function SearchForm({ onSearch, loading = false }) {
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [transportType, setTransportType] = useState("");

  function handleFormSubmit(event) {
    event.preventDefault();
    if (typeof onSearch === "function") {
      onSearch({
        origin: origin.trim(),
        destination: destination.trim(),
        transportType,
      });
    }
  }

  return (
    <Card
      title="Buscar trayectos"
      subtitle="Filtra por origen, destino y tipo de transporte disponible"
    >
      <form onSubmit={handleFormSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Field id="search-origin" label="Origen">
            <input
              id="search-origin"
              type="text"
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
              placeholder="Ej. Barcelona"
              className={INPUT_CLASS}
            />
          </Field>

          <Field id="search-destination" label="Destino">
            <input
              id="search-destination"
              type="text"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder="Ej. Madrid"
              className={INPUT_CLASS}
            />
          </Field>

          <Field id="search-transport" label="Transporte">
            <select
              id="search-transport"
              value={transportType}
              onChange={(e) => setTransportType(e.target.value)}
              className={INPUT_CLASS}
            >
              <option value="">Tren y Bus</option>
              <option value="train">Tren</option>
              <option value="bus">Bus</option>
            </select>
          </Field>
        </div>

        <div className="flex justify-end pt-1">
          <Button
            type="submit"
            variant="primary"
            size="md"
            loading={loading}
            className="w-full sm:w-auto"
          >
            Buscar billetes
          </Button>
        </div>
      </form>
    </Card>
  );
}

export default SearchForm;
