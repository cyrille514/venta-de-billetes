import { useEffect, useRef, useState } from "react";
import {
  CHECKED_BAG_FEE_CENTS,
  PAYMENT_METHODS,
  estimateBookingTotalCents,
  useTicketApp,
} from "./hooks/useTicketApp";
import { formatCents, formatItemPrice } from "./utils/formatters";
import { getTranslation } from "./utils/translations";
import { LanguageSelector } from "./components/LanguageSelector";
import { SocialFooter } from "./components/SocialFooter";
import { HeroBanner } from "./components/HeroBanner";
import { SearchForm } from "./components/SearchForm";
import { TripCard } from "./components/TripCard";
import { PaymentMethodSelector } from "./components/PaymentMethodSelector";
import Button from "./components/ui/Button";
import Card from "./components/ui/Card";
import { Badge, AlertBanner } from "./components/ui/Feedback";
import { Icon } from "./components/ui/Icon";
import { INPUT_CLASS } from "./components/ui/Field";

function formatDateTime(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString("es-ES", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatPassengerType(type) {
  if (type === "minor") return "Menor";
  if (type === "infant") return "Bebé";
  return "Adulto";
}

export default function App() {
  const searchSectionRef = useRef(null);
  const [lang, setLang] = useState(
    () => localStorage.getItem("app_lang") || "es",
  );
  const t = getTranslation(lang);

  useEffect(() => {
    localStorage.setItem("app_lang", lang);
    document.documentElement.lang = lang;
  }, [lang]);

  const {
    trips,
    selectedTrip,
    extraSegmentTripIds,
    passengerName,
    setPassengerName,
    passengerEmail,
    setPassengerEmail,
    passengers,
    setPassengers,
    infantNeedsSeat,
    setInfantNeedsSeat,
    baggage,
    setBaggage,
    paymentMethod,
    setPaymentMethod,
    pendingBooking,
    creatingBooking,
    paying,
    ticket,
    error,
    searchResetKey,
    token,
    email,
    setEmail,
    password,
    setPassword,
    loggingIn,
    summary,
    bookings,
    refundingId,
    loadTrips,
    handleGoHome,
    handleLogin,
    handleLogout,
    handleSelectTrip,
    handleAddExtraSegment,
    handleChangeExtraSegment,
    handleRemoveExtraSegment,
    handleBooking,
    handleOnlinePayment,
    handleRefund,
    handlePrintTicket,
  } = useTicketApp();

  const handleScrollToSearch = () => {
    searchSectionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  const extraTrips = (extraSegmentTripIds || [])
    .map((id) => trips.find((tr) => Number(tr.id) === Number(id)))
    .filter(Boolean);
  const selectedTrips = selectedTrip ? [selectedTrip, ...extraTrips] : [];
  const estimatedTotals = estimateBookingTotalCents({
    selectedTrips,
    passengers,
    infantNeedsSeat,
    baggage,
  });

  const ticketBooking = ticket?.booking || {};
  const ticketTrip = ticket?.trip || {};
  const ticketSegments = Array.isArray(ticket?.segments) ? ticket.segments : [];
  const ticketSeats = Array.isArray(ticket?.seats) ? ticket.seats : [];
  const ticketPassengers = ticketBooking.passengers || {
    adults: ticketBooking.adults_count ?? ticketBooking.seats_count ?? 1,
    minors: ticketBooking.minors_count ?? 0,
    infants: ticketBooking.infants_count ?? 0,
  };
  const ticketBaggage = ticketBooking.baggage || {
    cabin: ticketBooking.cabin_bags_count ?? 0,
    checked: ticketBooking.checked_bags_count ?? 0,
    fee_cents: ticketBooking.baggage_fee_cents ?? 0,
  };
  const ticketPassengerSummary = [
    ticketPassengers.adults ? `${ticketPassengers.adults} adulto(s)` : null,
    ticketPassengers.minors ? `${ticketPassengers.minors} menor(es)` : null,
    ticketPassengers.infants ? `${ticketPassengers.infants} bebé(s)` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="flex min-h-screen max-w-full flex-col overflow-x-hidden bg-slate-50 text-slate-900 antialiased">
      {/* Cabecera SaaS */}
      <header className="sticky top-0 z-20 border-b border-slate-200/90 bg-white/95 backdrop-blur-sm print:hidden">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-3.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div className="flex min-w-0 items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-base font-bold tracking-tight text-violet-600 sm:text-lg">
                  {t("appTitle")}
                </h1>
              </div>
              <p className="hidden truncate text-xl text-black">
                {t("appSubtitle")}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2 lg:hidden">
              <LanguageSelector value={lang} onChange={setLang} />
              {token && (
                <Button variant="secondary" size="sm" onClick={handleLogout}>
                  {t("logout")}
                </Button>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:gap-3">
            <div className="hidden lg:block">
              <LanguageSelector value={lang} onChange={setLang} />
            </div>

            {token ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={handleLogout}
                className="hidden lg:inline-flex"
              >
                {t("logout")}
              </Button>
            ) : (
              <form
                onSubmit={handleLogin}
                className="grid w-full grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_auto] lg:w-auto"
              >
                <input
                  type="email"
                  required
                  placeholder={t("operatorEmail")}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={INPUT_CLASS}
                />
                <input
                  type="password"
                  required
                  placeholder={t("password")}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={INPUT_CLASS}
                />
                <Button
                  type="submit"
                  variant="dark"
                  size="md"
                  loading={loggingIn}
                  className="w-full sm:w-auto"
                >
                  {t("login")}
                </Button>
              </form>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl min-w-0 flex-1 space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {/* Mensaje de error */}
        {error && (
          <div className="print:hidden">
            <AlertBanner
              message={error}
              tone="danger"
              actionLabel={t("back")}
              onAction={handleGoHome}
            />
          </div>
        )}

        {/* KPIs del Dashboard */}
        {summary && (
          <section
            aria-label="Resumen operativo"
            className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4 print:hidden"
          >
            <Card bodyClassName="p-5">
              <p className="text-xs font-medium text-slate-500">
                {t("netRevenue")}
              </p>
              <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                {formatCents(summary.kpis?.netRevenueCents)}
              </p>
            </Card>

            <Card bodyClassName="p-5">
              <p className="text-xs font-medium text-slate-500">
                {t("ticketsSold")}
              </p>
              <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                {summary.kpis?.ticketsSold ?? 0}
              </p>
            </Card>

            <Card bodyClassName="p-5">
              <p className="text-xs font-medium text-slate-500">
                {t("refunds")}
              </p>
              <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                {formatCents(summary.kpis?.refundedCents)}
              </p>
            </Card>

            <Card bodyClassName="p-5">
              <p className="text-xs font-medium text-slate-500">
                {t("trainVsBus")}
              </p>
              <p className="mt-2 flex flex-wrap items-center gap-1.5 text-base font-bold tracking-tight text-slate-900 tabular-nums sm:text-lg">
                <Icon name="train" className="h-4 w-4 text-indigo-600" />
                <span>
                  {summary.breakdownByTransport?.train?.ticketsSold ?? 0}
                </span>
                <span className="text-slate-300">·</span>
                <Icon name="bus" className="h-4 w-4 text-slate-600" />
                <span>
                  {summary.breakdownByTransport?.bus?.ticketsSold ?? 0}
                </span>
              </p>
            </Card>
          </section>
        )}

        {/* Reservas recientes y reembolsos */}
        {token && bookings.length > 0 && (
          <div className="print:hidden">
            <Card
              title="Reservas recientes y reembolsos"
              subtitle="Estado de pagos y devoluciones en tiempo real"
              badge={
                <Badge tone="neutral" className="tabular-nums">
                  {bookings.length}
                </Badge>
              }
              bodyClassName="p-0"
            >
              {/* Móvil (< 768px) */}
              <div className="divide-y divide-slate-200 md:hidden">
                {bookings.map((b) => {
                  const isRefunded =
                    b.status === "refunded" || b.payment_status === "refunded";
                  const canRefund =
                    !isRefunded &&
                    (b.status === "confirmed" ||
                      b.payment_status === "succeeded");

                  return (
                    <div key={b.id} className="min-w-0 space-y-2.5 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-900 tabular-nums">
                          {b.locator_code}
                        </span>
                        <Badge
                          tone={
                            isRefunded
                              ? "warning"
                              : b.status === "confirmed"
                                ? "success"
                                : "neutral"
                          }
                        >
                          {isRefunded ? "refunded" : b.status}
                        </Badge>
                      </div>

                      <div className="flex items-baseline justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-900">
                            {b.passenger_name}
                          </p>
                          <p className="truncate text-xs text-slate-500">
                            {b.origin} → {b.destination}
                          </p>
                        </div>
                        <span className="shrink-0 text-sm font-bold text-slate-900 tabular-nums">
                          {formatItemPrice(b)}
                        </span>
                      </div>

                      {canRefund && (
                        <Button
                          variant="danger"
                          size="sm"
                          fullWidth
                          loading={refundingId === b.id}
                          onClick={() => handleRefund(b.id)}
                        >
                          {refundingId === b.id
                            ? "Reembolsando..."
                            : "Reembolsar"}
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Tablet y Escritorio (>= 768px) */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full border-collapse text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-500">
                      <th className="px-6 py-3">Localizador</th>
                      <th className="px-4 py-3">Pasajero</th>
                      <th className="px-4 py-3">Trayecto</th>
                      <th className="px-4 py-3 text-right">Importe</th>
                      <th className="px-4 py-3">Estado</th>
                      <th className="px-6 py-3 text-right">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {bookings.map((b) => {
                      const isRefunded =
                        b.status === "refunded" ||
                        b.payment_status === "refunded";
                      const canRefund =
                        !isRefunded &&
                        (b.status === "confirmed" ||
                          b.payment_status === "succeeded");

                      return (
                        <tr key={b.id} className="hover:bg-slate-50/70">
                          <td className="px-6 py-3.5 font-mono text-xs font-bold text-slate-900 tabular-nums">
                            {b.locator_code}
                          </td>
                          <td className="px-4 py-3.5 font-medium text-slate-800">
                            {b.passenger_name}
                          </td>
                          <td className="px-4 py-3.5 text-slate-600">
                            {b.origin} → {b.destination}
                          </td>
                          <td className="px-4 py-3.5 text-right font-semibold text-slate-900 tabular-nums">
                            {formatItemPrice(b)}
                          </td>
                          <td className="px-4 py-3.5">
                            <Badge
                              tone={
                                isRefunded
                                  ? "warning"
                                  : b.status === "confirmed"
                                    ? "success"
                                    : "neutral"
                              }
                            >
                              {isRefunded ? "refunded" : b.status}
                            </Badge>
                          </td>
                          <td className="px-6 py-3.5 text-right">
                            {canRefund ? (
                              <Button
                                variant="danger"
                                size="sm"
                                loading={refundingId === b.id}
                                onClick={() => handleRefund(b.id)}
                              >
                                {refundingId === b.id
                                  ? "Reembolsando..."
                                  : "Reembolsar"}
                              </Button>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        )}

        {/* Página de presentación con imagen de autobuses */}
        {!selectedTrip && !pendingBooking && !ticket && (
          <div className="print:hidden">
            <HeroBanner
              onExploreTrips={handleScrollToSearch}
              title={t("heroTitle")}
              description={t("heroDesc")}
              ctaLabel={t("exploreTrips")}
            />
          </div>
        )}

        {/* Buscador */}
        <div ref={searchSectionRef} className="scroll-mt-24 print:hidden">
          <SearchForm key={searchResetKey} onSearch={loadTrips} />
        </div>

        {/* Paso 1: Formulario pasajero + pasajeros + equipaje + multi-tramo + pago */}
        {selectedTrip && (
          <div className="print:hidden">
            <Card
              title={`${selectedTrip.origin} → ${selectedTrip.destination}`}
              subtitle={
                <>
                  {t("newBookingSubtitle")}{" "}
                  <strong className="text-slate-900 tabular-nums">
                    {formatCents(estimatedTotals.totalCents)}
                  </strong>{" "}
                  <span className="text-xs text-slate-500">
                    (base {formatItemPrice(selectedTrip)})
                  </span>
                </>
              }
              badge={<Badge tone="info">{t("step1Badge")}</Badge>}
              actions={
                <Button variant="secondary" size="sm" onClick={handleGoHome}>
                  {t("back")}
                </Button>
              }
            >
              <form onSubmit={handleBooking} className="space-y-5">
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <input
                    type="text"
                    required
                    placeholder={t("passengerName")}
                    value={passengerName}
                    onChange={(e) => setPassengerName(e.target.value)}
                    className={INPUT_CLASS}
                  />
                  <input
                    type="email"
                    required
                    placeholder={t("passengerEmail")}
                    value={passengerEmail}
                    onChange={(e) => setPassengerEmail(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>

                {/* Pasajeros */}
                <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                      Pasajeros y asignación automática de asientos
                    </p>
                    <span className="text-xs text-slate-500 tabular-nums">
                      Total:{" "}
                      {(passengers.adults || 0) +
                        (passengers.minors || 0) +
                        (passengers.infants || 0)}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <label className="text-xs font-medium text-slate-700">
                      Adultos
                      <input
                        type="number"
                        min={0}
                        max={10}
                        value={passengers.adults}
                        onChange={(e) =>
                          setPassengers((prev) => ({
                            ...prev,
                            adults: Math.max(0, Number(e.target.value) || 0),
                          }))
                        }
                        className={`mt-1 ${INPUT_CLASS} tabular-nums`}
                      />
                    </label>
                    <label className="text-xs font-medium text-slate-700">
                      Menores (-25 %)
                      <input
                        type="number"
                        min={0}
                        max={10}
                        value={passengers.minors}
                        onChange={(e) =>
                          setPassengers((prev) => ({
                            ...prev,
                            minors: Math.max(0, Number(e.target.value) || 0),
                          }))
                        }
                        className={`mt-1 ${INPUT_CLASS} tabular-nums`}
                      />
                    </label>
                    <label className="text-xs font-medium text-slate-700">
                      Bebés
                      <input
                        type="number"
                        min={0}
                        max={10}
                        value={passengers.infants}
                        onChange={(e) =>
                          setPassengers((prev) => ({
                            ...prev,
                            infants: Math.max(0, Number(e.target.value) || 0),
                          }))
                        }
                        className={`mt-1 ${INPUT_CLASS} tabular-nums`}
                      />
                    </label>
                  </div>

                  {(passengers.infants || 0) > 0 && (
                    <label className="flex items-center gap-2 text-xs text-slate-700">
                      <input
                        type="checkbox"
                        checked={infantNeedsSeat}
                        onChange={(e) => setInfantNeedsSeat(e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                      />
                      Solicitar asiento propio para bebé (-50 %)
                    </label>
                  )}
                </div>

                {/* Equipaje */}
                <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Equipaje
                  </p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="text-xs font-medium text-slate-700">
                      Equipaje de mano
                      <input
                        type="number"
                        min={0}
                        max={20}
                        value={baggage.cabin}
                        onChange={(e) =>
                          setBaggage((prev) => ({
                            ...prev,
                            cabin: Math.max(0, Number(e.target.value) || 0),
                          }))
                        }
                        className={`mt-1 ${INPUT_CLASS} tabular-nums`}
                      />
                    </label>
                    <label className="text-xs font-medium text-slate-700">
                      Maletas facturadas ({formatCents(CHECKED_BAG_FEE_CENTS)}
                      /ud)
                      <input
                        type="number"
                        min={0}
                        max={20}
                        value={baggage.checked}
                        onChange={(e) =>
                          setBaggage((prev) => ({
                            ...prev,
                            checked: Math.max(0, Number(e.target.value) || 0),
                          }))
                        }
                        className={`mt-1 ${INPUT_CLASS} tabular-nums`}
                      />
                    </label>
                  </div>
                </div>

                {/* Destinos adicionales */}
                <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                      Destinos adicionales (multi-tramo)
                    </p>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={handleAddExtraSegment}
                    >
                      + Añadir destino
                    </Button>
                  </div>

                  {extraSegmentTripIds.map((segmentId, idx) => (
                    <div
                      key={`seg-${idx}`}
                      className="flex flex-col gap-2 sm:flex-row sm:items-center"
                    >
                      <select
                        value={segmentId}
                        onChange={(e) =>
                          handleChangeExtraSegment(idx, e.target.value)
                        }
                        className={`${INPUT_CLASS} flex-1`}
                      >
                        <option value="">
                          Selecciona siguiente trayecto...
                        </option>
                        {trips.map((tr) => (
                          <option key={tr.id} value={tr.id}>
                            {tr.origin} → {tr.destination} (
                            {formatItemPrice(tr)}, disp. {tr.available_seats})
                          </option>
                        ))}
                      </select>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveExtraSegment(idx)}
                      >
                        Quitar
                      </Button>
                    </div>
                  ))}
                </div>

                <PaymentMethodSelector
                  methods={PAYMENT_METHODS}
                  value={paymentMethod}
                  onChange={setPaymentMethod}
                />

                <div className="flex flex-col justify-between gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
                  <div className="text-xs text-slate-600 tabular-nums">
                    Tramos: {formatCents(estimatedTotals.segmentsTotal)} ·
                    Equipaje: {formatCents(estimatedTotals.baggageFeeCents)}
                  </div>
                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    loading={creatingBooking}
                    className="w-full sm:w-auto"
                  >
                    {t("continueToPayment")} (
                    {formatCents(estimatedTotals.totalCents)})
                  </Button>
                </div>
              </form>
            </Card>
          </div>
        )}

        {/* Paso 2: Reserva creada y pago en línea */}
        {pendingBooking && (
          <div className="print:hidden">
            <Card
              title={
                pendingBooking.segments?.length > 1
                  ? `${pendingBooking.segments[0].trip?.origin} → ${pendingBooking.segments[pendingBooking.segments.length - 1].trip?.destination} (${pendingBooking.segments.length} tramos)`
                  : `${pendingBooking.trip?.origin} → ${pendingBooking.trip?.destination}`
              }
              subtitle={`${t("passengerLabel")}: ${pendingBooking.passengerName} (${pendingBooking.passengerEmail})`}
              badge={
                <>
                  <Badge tone="warning">{t("step2Badge")}</Badge>
                  <span className="font-mono text-xs font-bold text-slate-700 tabular-nums">
                    {pendingBooking.booking?.locator_code}
                  </span>
                </>
              }
              actions={
                <Button variant="secondary" size="sm" onClick={handleGoHome}>
                  {t("back")}
                </Button>
              }
            >
              <div className="space-y-5">
                {pendingBooking.segments?.length > 0 && (
                  <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
                    {pendingBooking.segments.map((seg, idx) => (
                      <div
                        key={seg.id || idx}
                        className="flex flex-wrap items-center justify-between gap-2"
                      >
                        <span className="font-medium text-slate-800">
                          Tramo {seg.order || idx + 1}: {seg.trip?.origin} →{" "}
                          {seg.trip?.destination}
                        </span>
                        <span className="font-mono text-slate-600">
                          {(seg.seats || [])
                            .map((s) => s.seat_code)
                            .join(", ") || `${seg.seats_count} plaza(s)`}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <PaymentMethodSelector
                  methods={PAYMENT_METHODS}
                  value={paymentMethod}
                  onChange={setPaymentMethod}
                  title=""
                />

                <div className="flex flex-col justify-between gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
                  <span className="text-base font-bold text-slate-900 tabular-nums">
                    {t("totalToPay")}{" "}
                    {formatItemPrice(
                      pendingBooking.booking || pendingBooking.trip,
                    )}
                  </span>
                  <Button
                    type="button"
                    variant="success"
                    size="lg"
                    loading={paying}
                    onClick={handleOnlinePayment}
                    className="w-full sm:w-auto"
                  >
                    {paying ? t("processingPayment") : t("payNow")}
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        )}

        {/* Paso 3: Billete confirmado + Impresión */}
        {ticket && (
          <Card
            title={
              ticketBooking.route_summary ||
              `${ticketTrip.origin} → ${ticketTrip.destination}`
            }
            subtitle={
              <>
                {t("locator")}{" "}
                <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                  {ticketBooking.locator_code}
                </span>
              </>
            }
            badge={<Badge tone="success">{t("step3Badge")}</Badge>}
            actions={
              <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row print:hidden">
                <Button variant="dark" size="md" onClick={handlePrintTicket}>
                  {t("printTicket")}
                </Button>
                <Button variant="success" size="md" onClick={handleGoHome}>
                  {t("backHome")}
                </Button>
              </div>
            }
            className="print:border-slate-300 print:shadow-none"
          >
            <div className="space-y-4">
              <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <dt className="text-xs text-slate-500">{t("operator")}</dt>
                  <dd className="mt-0.5 font-semibold text-slate-900">
                    {ticketTrip.operator_name || ticketTrip.operator || "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">
                    {t("passengerLabel")}
                  </dt>
                  <dd className="mt-0.5 font-semibold text-slate-900">
                    {ticket.passengerName ||
                      ticketBooking.passenger_name ||
                      "—"}
                  </dd>
                  {ticket.passengerEmail && (
                    <dd className="text-xs text-slate-500 break-all">
                      {ticket.passengerEmail}
                    </dd>
                  )}
                </div>
                <div>
                  <dt className="text-xs text-slate-500">
                    {t("paymentMethod")}
                  </dt>
                  <dd className="mt-0.5 font-semibold uppercase text-slate-900">
                    {ticketBooking.payment_method || paymentMethod}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">{t("totalPaid")}</dt>
                  <dd className="mt-0.5 font-bold text-slate-900 tabular-nums">
                    {formatItemPrice(ticketBooking || ticketTrip)}
                  </dd>
                </div>
              </dl>

              <dl className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-slate-500">Pasajeros</dt>
                  <dd className="mt-0.5 font-medium text-slate-900">
                    {ticketPassengerSummary ||
                      `${ticketBooking.seats_count || 1} plaza(s)`}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Equipaje</dt>
                  <dd className="mt-0.5 font-medium text-slate-900">
                    Mano: {ticketBaggage.cabin || 0} · Facturado:{" "}
                    {ticketBaggage.checked || 0}
                    {Number(ticketBaggage.fee_cents) > 0 &&
                      ` (${formatCents(ticketBaggage.fee_cents)})`}
                  </dd>
                </div>
              </dl>

              {ticketSegments.length > 0 ? (
                <div className="space-y-2.5 rounded-xl border border-slate-200 p-3.5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Tramos y asientos asignados
                  </p>
                  {ticketSegments.map((seg, idx) => {
                    const segSeats = Array.isArray(seg.seats) ? seg.seats : [];
                    const dep = formatDateTime(seg.trip?.departure_at);
                    const arr = formatDateTime(seg.trip?.arrival_at);

                    return (
                      <div
                        key={seg.id || idx}
                        className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-sm"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900">
                            Tramo {seg.order || idx + 1}: {seg.trip?.origin} →{" "}
                            {seg.trip?.destination}
                          </span>
                          <span className="text-xs font-medium text-slate-600 tabular-nums">
                            {formatCents(seg.amount_cents)}
                          </span>
                        </div>
                        {(dep || arr) && (
                          <p className="mt-1 text-xs text-slate-500">
                            {dep ? `Salida: ${dep}` : ""}
                            {dep && arr ? " · " : ""}
                            {arr ? `Llegada: ${arr}` : ""}
                          </p>
                        )}
                        {segSeats.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {segSeats.map((seat, seatIdx) => (
                              <span
                                key={seat.id || seatIdx}
                                className="rounded border border-slate-300 bg-white px-2 py-0.5 text-xs font-medium text-slate-800"
                              >
                                Asiento {seat.seat_code} (
                                {formatPassengerType(seat.passenger_type)})
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                ticketSeats.length > 0 && (
                  <div className="rounded-xl border border-slate-200 p-3.5">
                    <p className="text-xs text-slate-500">Asientos asignados</p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {ticketSeats.map((seat, idx) => (
                        <span
                          key={seat.id || idx}
                          className="rounded border border-slate-300 bg-white px-2 py-0.5 text-xs font-medium text-slate-800"
                        >
                          {seat.seat_code} (
                          {formatPassengerType(seat.passenger_type)})
                        </span>
                      ))}
                    </div>
                  </div>
                )
              )}
            </div>
          </Card>
        )}

        {/* Listado de trayectos */}
        <section
          aria-label="Trayectos disponibles"
          className="space-y-3.5 print:hidden"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900 sm:text-base">
              {t("availableTrips")}
            </h2>
            <Badge tone="neutral" className="tabular-nums">
              {trips.length}
            </Badge>
          </div>

          {trips.length === 0 ? (
            <Card>
              <p className="text-center text-sm text-slate-500">
                {t("noTripsFound")}
              </p>
            </Card>
          ) : (
            <div className="space-y-3.5">
              {trips.map((trip) => (
                <TripCard
                  key={trip.id}
                  trip={trip}
                  onSelect={handleSelectTrip}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      <SocialFooter
        followText={t("followUs")}
        rightsText={t("allRightsReserved")}
      />
    </div>
  );
}
