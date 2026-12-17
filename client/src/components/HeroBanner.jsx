import Button from "./ui/Button";
import { Badge } from "./ui/Feedback";
import { Icon } from "./ui/Icon";

// Remplace ces URLs par tes images locales dans client/public/images/
// (ex: /images/travel-bus.jpg et /images/travel-train.jpg) si besoin.
const BUS_IMAGE =
  "https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=1400&q=80";

const TRAIN_IMAGE =
  "https://images.unsplash.com/photo-1474487548417-781cb71495f3?auto=format&fit=crop&w=1400&q=80";

export function HeroBanner({
  onExploreTrips,
  title = "Viaja en autobús y tren con billetes claros y sin esperas",
  description = "Compara rutas, horarios y plazas disponibles en un solo lugar, completa tu reserva en minutos y descarga o imprime tu billete al instante.",
  ctaLabel = "Buscar trayectos",
}) {
  return (
    <section
      aria-label="Presentación de la aplicación"
      className="min-w-0 overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-sm"
    >
      <div className="flex flex-col">
        {/* Deux images horizontales côte à côte */}
        <div className="grid grid-cols-1 gap-3 border-b border-slate-700 bg-slate-950/70 p-3 sm:grid-cols-2">
          <figure className="relative h-56 min-w-0 overflow-hidden rounded-xl border border-slate-700 bg-slate-800 sm:h-64 lg:h-72">
            <img
              src={BUS_IMAGE}
              alt="Autobús moderno de larga distancia"
              loading="lazy"
              className="h-full w-full object-cover object-center"
            />
            <figcaption className="absolute bottom-2.5 left-2.5 rounded-lg border border-slate-600 bg-slate-900/90 px-2.5 py-1 text-xs font-semibold text-slate-100">
              Bus
            </figcaption>
          </figure>

          <figure className="relative h-56 min-w-0 overflow-hidden rounded-xl border border-slate-700 bg-slate-800 sm:h-64 lg:h-72">
            <img
              src={TRAIN_IMAGE}
              alt="Tren moderno en vía férrea"
              loading="lazy"
              className="h-full w-full object-cover object-center"
            />
            <figcaption className="absolute bottom-2.5 left-2.5 rounded-lg border border-slate-600 bg-slate-900/90 px-2.5 py-1 text-xs font-semibold text-slate-100">
              Train
            </figcaption>
          </figure>
        </div>

        {/* Badge, titre, description et bouton juste en dessous */}
        <div className="flex min-w-0 flex-col gap-4 p-5 sm:p-7">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="info">Tren y Autobús</Badge>
            </div>

            <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl lg:text-3xl">
              {title}
            </h2>

            <p className="max-w-3xl text-sm text-emerald-400 sm:text-base">
              {description}
            </p>
          </div>

          <div className="flex flex-col gap-2.5 pt-1 sm:flex-row sm:items-center">
            <Button
              type="button"
              variant="primary"
              size="lg"
              onClick={onExploreTrips}
              className="w-full sm:w-auto"
            >
              <span>{ctaLabel}</span>
              <Icon name="arrow-right" className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}

export default HeroBanner;
