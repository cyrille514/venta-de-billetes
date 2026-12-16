import Button from "./ui/Button";
import { Badge } from "./ui/Feedback";
import { Icon } from "./ui/Icon";

// Remplace cette URL par une image locale (ex: /images/travel-bus.jpg dans client/public/images/)
// si tu veux éviter toute dépendance externe ou blocage réseau.
const BUS_HERO_IMAGE =
  "https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=1400&q=80";

export function HeroBanner({ onExploreTrips }) {
  return (
    <section
      aria-label="Presentación de la aplicación"
      className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12">
        <div className="flex min-w-0 flex-col justify-between gap-5 p-5 sm:p-7 lg:col-span-7">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="info">Tren y Autobús</Badge>
              <Badge tone="neutral">Confirmación inmediata</Badge>
            </div>

            <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl lg:text-3xl">
              Viaja en autobús y tren con billetes claros y sin esperas
            </h2>

            <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
              Compara rutas, horarios y plazas disponibles en un solo lugar,
              completa tu reserva en minutos y descarga o imprime tu billete al
              instante.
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
              <span>Buscar trayectos</span>
              <Icon name="arrow-right" className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="relative min-h-[210px] min-w-0 bg-slate-100 sm:min-h-[260px] lg:col-span-5">
          <img
            src={BUS_HERO_IMAGE}
            alt="Autobuses de viaje modernos listos para ruta"
            loading="lazy"
            className="h-full w-full object-cover object-center"
          />
        </div>
      </div>
    </section>
  );
}

export default HeroBanner;
