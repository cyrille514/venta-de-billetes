import Card from "./ui/Card";
import Button from "./ui/Button";
import { Badge } from "./ui/Feedback";
import { Icon } from "./ui/Icon";
import { formatCents, formatTime } from "../utils/formatters";
import { getTranslation } from "../utils/translations";

const fallbackT = getTranslation("es");

export function TripCard({ trip, onSelect, t = fallbackT }) {
  const isTrain = trip.transport_type === "train";
  const transportLabel = isTrain ? t("trainOnly") : t("busOnly");
  const badgeTone = isTrain ? "info" : "neutral";
  const seats = Number(trip.available_seats ?? 0);
  const isSoldOut = seats <= 0;
  const seatsText =
    seats === 1 ? `1 ${t("seatSingular")}` : `${seats} ${t("seatsPlural")}`;

  return (
    <Card bodyClassName="p-4 sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={badgeTone}>
              <Icon
                name={isTrain ? "train" : "bus"}
                className="mr-1.5 h-3.5 w-3.5 shrink-0"
              />
              {transportLabel}
            </Badge>
            <span className="truncate text-xs font-medium text-slate-600">
              {trip.operator_name}
            </span>
            <span className="text-xs text-slate-400">·</span>
            <span className="text-xs font-medium text-slate-600 tabular-nums">
              {isSoldOut ? t("soldOutSeats") : seatsText}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-base font-semibold text-slate-900 sm:text-lg">
            <span className="min-w-0 truncate">{trip.origin}</span>
            <Icon
              name="arrow-right"
              className="h-4 w-4 shrink-0 text-slate-400"
            />
            <span className="min-w-0 truncate">{trip.destination}</span>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 tabular-nums">
            <span>
              {t("departureLabel")}{" "}
              <strong className="font-medium text-slate-900">
                {formatTime(trip.departure_at)}
              </strong>
            </span>
            <span>
              {t("arrivalLabel")}{" "}
              <strong className="font-medium text-slate-900">
                {formatTime(trip.arrival_at)}
              </strong>
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-between gap-4 border-t border-slate-100 pt-3 sm:flex-col sm:items-end sm:justify-center sm:border-t-0 sm:pt-0">
          <div className="text-left sm:text-right">
            <p className="text-xs text-slate-500">{t("fromPrice")}</p>
            <p className="text-lg font-bold tracking-tight text-slate-900 tabular-nums">
              {formatCents(trip.price_cents)}
            </p>
          </div>

          <Button
            variant="primary"
            size="md"
            disabled={isSoldOut}
            onClick={() => onSelect && onSelect(trip)}
            className="sm:min-w-[120px]"
          >
            {isSoldOut ? t("soldOutAction") : t("selectTrip")}
          </Button>
        </div>
      </div>
    </Card>
  );
}

export default TripCard;
