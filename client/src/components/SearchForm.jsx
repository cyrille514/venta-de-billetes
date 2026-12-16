import { useState } from "react";
import Card from "./ui/Card";
import Button from "./ui/Button";
import { Field, INPUT_CLASS } from "./ui/Field";
import { getTranslation } from "../utils/translations";

const fallbackT = getTranslation("es");

export function SearchForm({ onSearch, loading = false, t = fallbackT }) {
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [transportType, setTransportType] = useState("");

  function emitSearch(nextOrigin, nextDestination, nextTransportType) {
    if (typeof onSearch === "function") {
      onSearch({
        origin: nextOrigin.trim(),
        destination: nextDestination.trim(),
        transportType: nextTransportType,
      });
    }
  }

  function handleFormSubmit(event) {
    event.preventDefault();
    emitSearch(origin, destination, transportType);
  }

  function handleTransportChange(event) {
    const nextTransport = event.target.value;
    setTransportType(nextTransport);
    emitSearch(origin, destination, nextTransport);
  }

  return (
    <Card title={t("searchTitle")} subtitle={t("searchSubtitle")}>
      <form onSubmit={handleFormSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Field id="search-origin" label={t("originLabel")}>
            <input
              id="search-origin"
              type="text"
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
              placeholder={t("originPlaceholder")}
              className={INPUT_CLASS}
            />
          </Field>

          <Field id="search-destination" label={t("destinationLabel")}>
            <input
              id="search-destination"
              type="text"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder={t("destinationPlaceholder")}
              className={INPUT_CLASS}
            />
          </Field>

          <Field id="search-transport" label={t("transportLabel")}>
            <select
              id="search-transport"
              value={transportType}
              onChange={handleTransportChange}
              className={INPUT_CLASS}
            >
              <option value="">{t("allTransport")}</option>
              <option value="bus">{t("busOnly")}</option>
              <option value="train">{t("trainOnly")}</option>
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
            {t("searchTicketsButton")}
          </Button>
        </div>
      </form>
    </Card>
  );
}

export default SearchForm;
