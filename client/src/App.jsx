import { useEffect, useState } from "react";
import {
  fetchTrips,
  bookTrip,
  createCheckoutSession,
  verifyPaymentSession,
  loginRequest,
  fetchDashboardSummary,
  fetchBookingsList,
  refundBookingRequest,
} from "./services/api";
import { SearchForm } from "./components/SearchForm";
import { TripCard } from "./components/TripCard";

const PAYMENT_METHODS = [
  { id: "card", label: "Tarjeta (Crédito / Débito)", badge: "Stripe" },
  { id: "bizum", label: "Bizum", badge: "Móvil ES" },
  { id: "wallet", label: "Apple Pay / Google Pay", badge: "Express" },
];

export default function App() {
  const [trips, setTrips] = useState([]);
  const [selectedTrip, setSelectedTrip] = useState(null);
  const [passengerName, setPassengerName] = useState("");
  const [passengerEmail, setPassengerEmail] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("card");
  const [pendingBooking, setPendingBooking] = useState(null);
  const [paying, setPaying] = useState(false);
  const [ticket, setTicket] = useState(null);
  const [error, setError] = useState("");
  const [searchResetKey, setSearchResetKey] = useState(0);

  // Estado de sesión, dashboard y reembolsos
  const [token, setToken] = useState(() => localStorage.getItem("token") || "");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [summary, setSummary] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [refundingId, setRefundingId] = useState(null);

  const loadTrips = async (filters = {}) => {
    try {
      setError("");
      const data = await fetchTrips(filters);
      setTrips(data.trips || []);
    } catch (err) {
      setError(err.message);
    }
  };

  const loadBookings = async (authToken) => {
    if (!authToken) {
      setBookings([]);
      return;
    }
    try {
      const data = await fetchBookingsList(authToken);
      setBookings(data.bookings || []);
    } catch (err) {
      setBookings([]);
      setError(err.message);
    }
  };

  const loadSummary = async (authToken) => {
    try {
      const data = await fetchDashboardSummary(authToken, 30);
      setSummary(data);
    } catch {
      setSummary(null);
    }
  };

  useEffect(() => {
    loadTrips();
    if (token) {
      loadSummary(token);
      loadBookings(token);
    } else {
      setBookings([]);
    }
  }, [token]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paymentStatus = params.get("payment");
    const sessionId = params.get("session_id");
    const bookingId = params.get("bookingId");

    if (paymentStatus === "success" && (sessionId || bookingId)) {
      (async () => {
        try {
          const query = sessionId
            ? `session_id=${encodeURIComponent(sessionId)}`
            : `bookingId=${encodeURIComponent(bookingId)}`;
          const verified = await verifyPaymentSession(query);
          if (verified.ticket) {
            setTicket(verified.ticket);
            loadTrips();
            if (token) {
              loadSummary(token);
              loadBookings(token);
            }
          }
        } catch (err) {
          setError(err.message);
        } finally {
          window.history.replaceState({}, "", window.location.pathname);
        }
      })();
    } else if (paymentStatus === "cancelled") {
      setError("El pago en línea fue cancelado. Puedes intentarlo de nuevo.");
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, [token]);

  const handleGoHome = async () => {
    setSelectedTrip(null);
    setPendingBooking(null);
    setPassengerName("");
    setPassengerEmail("");
    setPaymentMethod("card");
    setTicket(null);
    setError("");
    setSearchResetKey((prev) => prev + 1);
    await loadTrips();
    if (token) {
      await Promise.all([loadSummary(token), loadBookings(token)]);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      setError("");
      const data = await loginRequest({ email, password });
      localStorage.setItem("token", data.token);
      setToken(data.token);
      setEmail("");
      setPassword("");
    } catch (err) {
      setError(err.message);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    setToken("");
    setSummary(null);
    setBookings([]);
  };

  const handleSelectTrip = (trip) => {
    setTicket(null);
    setPendingBooking(null);
    setError("");
    setSelectedTrip(trip);
  };

  const handleBooking = async (e) => {
    e.preventDefault();
    if (!selectedTrip) return;

    try {
      setError("");
      const result = await bookTrip({
        tripId: selectedTrip.id,
        passengerName,
        passengerEmail,
        seatsCount: 1,
      });

      const createdBooking = result.booking || result;
      const tripData = result.trip || selectedTrip;

      setPendingBooking({
        booking: createdBooking,
        trip: tripData,
        passengerName,
        passengerEmail,
        paymentMethod,
      });
      setSelectedTrip(null);
      loadTrips();
      if (token) {
        loadSummary(token);
        loadBookings(token);
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const handleOnlinePayment = async () => {
    if (!pendingBooking) return;
    setPaying(true);
    setError("");

    try {
      const data = await createCheckoutSession({
        bookingId: pendingBooking.booking?.id,
        paymentMethod,
      });

      if (data.url) {
        window.location.href = data.url;
        return;
      }

      if (data.ticket) {
        setTicket(data.ticket);
      } else {
        setTicket({
          booking: {
            ...pendingBooking.booking,
            status: "confirmed",
            payment_method: paymentMethod,
          },
          trip: pendingBooking.trip,
          passengerName: pendingBooking.passengerName,
          passengerEmail: pendingBooking.passengerEmail,
        });
      }

      setPendingBooking(null);
      if (token) {
        loadSummary(token);
        loadBookings(token);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setPaying(false);
    }
  };

  const handleRefund = async (bookingId) => {
    if (!token || !bookingId) return;
    setRefundingId(bookingId);
    setError("");

    try {
      await refundBookingRequest(bookingId, token);
      await Promise.all([loadSummary(token), loadBookings(token), loadTrips()]);
    } catch (err) {
      setError(err.message);
    } finally {
      setRefundingId(null);
    }
  };

  const handlePrintTicket = () => {
    window.print();
  };

  const formatPriceEuros = (item) => {
    if (typeof item?.total_amount_cents === "number") {
      return `${(item.total_amount_cents / 100).toFixed(2)} €`;
    }
    if (typeof item?.price_cents === "number") {
      return `${(item.price_cents / 100).toFixed(2)} €`;
    }
    if (item?.price != null) {
      return `${Number(item.price).toFixed(2)} €`;
    }
    return "—";
  };

  return (
    <div className="min-h-screen max-w-full overflow-x-hidden bg-slate-50 text-slate-900 antialiased">
      {/* Cabecera SaaS */}
      <header className="sticky top-0 z-20 border-b border-slate-200/90 bg-white/95 backdrop-blur-xs print:hidden">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div className="flex min-w-0 items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={handleGoHome}
                className="inline-flex h-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-slate-900"
              >
                ← Volver
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-indigo-600 text-[11px] font-bold text-white">
                    RB
                  </span>
                  <h1 className="truncate text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                    Rail &amp; Bus Tickets
                  </h1>
                </div>
                <p className="hidden truncate text-xs text-slate-500 sm:block">
                  Reserva de billetes, pago en línea y panel de control
                </p>
              </div>
            </div>

            {token && (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex h-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-slate-900 lg:hidden"
              >
                Cerrar sesión
              </button>
            )}
          </div>

          {token ? (
            <button
              type="button"
              onClick={handleLogout}
              className="hidden h-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-slate-900 lg:inline-flex"
            >
              Cerrar sesión
            </button>
          ) : (
            <form
              onSubmit={handleLogin}
              className="grid w-full grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_auto] lg:w-auto"
            >
              <input
                type="email"
                required
                placeholder="Correo operador"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-9 w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15"
              />
              <input
                type="password"
                required
                placeholder="Contraseña"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-9 w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15"
              />
              <button
                type="submit"
                className="inline-flex h-9 w-full items-center justify-center rounded-lg bg-slate-900 px-4 text-xs font-semibold text-white transition hover:bg-slate-800 sm:w-auto"
              >
                Entrar
              </button>
            </form>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {/* Mensaje de error */}
        {error && (
          <div
            role="alert"
            className="flex flex-col justify-between gap-3 rounded-xl border border-red-200 bg-red-50/90 p-4 text-sm text-red-800 sm:flex-row sm:items-center print:hidden"
          >
            <span className="font-medium">{error}</span>
            <button
              type="button"
              onClick={handleGoHome}
              className="inline-flex h-8 shrink-0 items-center justify-center rounded-lg border border-red-200 bg-white px-3 text-xs font-semibold text-red-700 transition hover:bg-red-100/60"
            >
              ← Volver
            </button>
          </div>
        )}

        {/* KPIs del Dashboard */}
        {summary && (
          <section
            aria-label="Resumen operativo"
            className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4 print:hidden"
          >
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
              <p className="text-xs font-medium text-slate-500">
                Ingresos netos (30d)
              </p>
              <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                {(summary.kpis.netRevenueCents / 100).toFixed(2)} €
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
              <p className="text-xs font-medium text-slate-500">
                Billetes vendidos
              </p>
              <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                {summary.kpis.ticketsSold}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
              <p className="text-xs font-medium text-slate-500">Reembolsos</p>
              <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                {(summary.kpis.refundedCents / 100).toFixed(2)} €
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
              <p className="text-xs font-medium text-slate-500">
                Tren vs Bus (billetes)
              </p>
              <p className="mt-2 text-base font-bold tracking-tight text-slate-900 tabular-nums sm:text-lg">
                Tren: {summary.breakdownByTransport.train.ticketsSold}{" "}
                <span className="text-slate-300">·</span> Bus:{" "}
                {summary.breakdownByTransport.bus.ticketsSold}
              </p>
            </div>
          </section>
        )}

        {/* Reservas recientes y reembolsos (Tarjetas en móvil, tabla en >= md) */}
        {token && bookings.length > 0 && (
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs print:hidden">
            <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-4 sm:px-6">
              <div>
                <h2 className="text-sm font-bold text-slate-900 sm:text-base">
                  Reservas recientes y reembolsos
                </h2>
                <p className="text-xs text-slate-500">
                  Estado de pagos y devoluciones en tiempo real
                </p>
              </div>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600 tabular-nums">
                {bookings.length}
              </span>
            </div>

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
                  <div key={b.id} className="space-y-2.5 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-900 tabular-nums">
                        {b.locator_code}
                      </span>
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          isRefunded
                            ? "bg-amber-100 text-amber-800"
                            : b.status === "confirmed"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {isRefunded ? "refunded" : b.status}
                      </span>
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
                        {formatPriceEuros(b)}
                      </span>
                    </div>

                    {canRefund && (
                      <button
                        type="button"
                        disabled={refundingId === b.id}
                        onClick={() => handleRefund(b.id)}
                        className="inline-flex h-9 w-full items-center justify-center rounded-lg bg-rose-600 px-3 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:opacity-50"
                      >
                        {refundingId === b.id
                          ? "Reembolsando..."
                          : "Reembolsar"}
                      </button>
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
                          {formatPriceEuros(b)}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              isRefunded
                                ? "bg-amber-100 text-amber-800"
                                : b.status === "confirmed"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-slate-100 text-slate-700"
                            }`}
                          >
                            {isRefunded ? "refunded" : b.status}
                          </span>
                        </td>
                        <td className="px-6 py-3.5 text-right">
                          {canRefund ? (
                            <button
                              type="button"
                              disabled={refundingId === b.id}
                              onClick={() => handleRefund(b.id)}
                              className="inline-flex h-8 items-center justify-center rounded-lg bg-rose-600 px-3 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:opacity-50"
                            >
                              {refundingId === b.id
                                ? "Reembolsando..."
                                : "Reembolsar"}
                            </button>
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
          </section>
        )}

        {/* Buscador */}
        <div className="print:hidden">
          <SearchForm key={searchResetKey} onSearch={loadTrips} />
        </div>

        {/* Paso 1: Formulario pasajero + método de pago */}
        {selectedTrip && (
          <section className="space-y-5 rounded-2xl border border-indigo-200 bg-white p-5 shadow-2xs sm:p-6 print:hidden">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                  Nueva reserva
                </span>
                <h2 className="mt-0.5 text-base font-bold text-slate-900 sm:text-lg">
                  {selectedTrip.origin} → {selectedTrip.destination}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                  Importe total:{" "}
                  <strong className="text-slate-900">
                    {formatPriceEuros(selectedTrip)}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                onClick={handleGoHome}
                className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                ← Volver
              </button>
            </div>

            <form onSubmit={handleBooking} className="space-y-5">
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  placeholder="Nombre del pasajero"
                  value={passengerName}
                  onChange={(e) => setPassengerName(e.target.value)}
                  className="h-11 w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15"
                />
                <input
                  type="email"
                  required
                  placeholder="Correo del pasajero"
                  value={passengerEmail}
                  onChange={(e) => setPassengerEmail(e.target.value)}
                  className="h-11 w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15"
                />
              </div>

              <div>
                <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Método de pago en línea
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {PAYMENT_METHODS.map((method) => {
                    const active = paymentMethod === method.id;
                    return (
                      <button
                        key={method.id}
                        type="button"
                        onClick={() => setPaymentMethod(method.id)}
                        className={`flex items-center justify-between gap-2 rounded-xl border p-3.5 text-left text-sm transition ${
                          active
                            ? "border-indigo-600 bg-indigo-50/40 font-semibold text-slate-900 ring-2 ring-indigo-600/15"
                            : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                        }`}
                      >
                        <span className="truncate">{method.label}</span>
                        <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                          {method.badge}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-indigo-600 px-5 text-sm font-semibold text-white transition hover:bg-indigo-700 sm:w-auto"
                >
                  Continuar al pago ({formatPriceEuros(selectedTrip)})
                </button>
              </div>
            </form>
          </section>
        )}

        {/* Paso 2: Reserva creada y pago en línea */}
        {pendingBooking && (
          <section className="space-y-5 rounded-2xl border border-amber-200 bg-white p-5 shadow-2xs sm:p-6 print:hidden">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">
                    Pendiente de pago
                  </span>
                  <span className="font-mono text-xs font-bold text-slate-700 tabular-nums">
                    {pendingBooking.booking?.locator_code}
                  </span>
                </div>
                <h2 className="mt-1.5 text-base font-bold text-slate-900 sm:text-lg">
                  {pendingBooking.trip?.origin} →{" "}
                  {pendingBooking.trip?.destination}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Pasajero: {pendingBooking.passengerName} (
                  {pendingBooking.passengerEmail})
                </p>
              </div>
              <button
                type="button"
                onClick={handleGoHome}
                className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                ← Volver
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {PAYMENT_METHODS.map((method) => {
                const active = paymentMethod === method.id;
                return (
                  <button
                    key={method.id}
                    type="button"
                    onClick={() => setPaymentMethod(method.id)}
                    className={`flex items-center justify-between gap-2 rounded-xl border p-3.5 text-left text-sm transition ${
                      active
                        ? "border-indigo-600 bg-indigo-50/40 font-semibold text-slate-900 ring-2 ring-indigo-600/15"
                        : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                    }`}
                  >
                    <span className="truncate">{method.label}</span>
                    <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                      {method.badge}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col justify-between gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
              <span className="text-base font-bold text-slate-900 tabular-nums">
                Total a pagar:{" "}
                {formatPriceEuros(
                  pendingBooking.booking || pendingBooking.trip,
                )}
              </span>
              <button
                type="button"
                disabled={paying}
                onClick={handleOnlinePayment}
                className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-emerald-600 px-6 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60 sm:w-auto"
              >
                {paying ? "Procesando pago..." : "Pagar ahora en línea"}
              </button>
            </div>
          </section>
        )}

        {/* Paso 3: Billete confirmado + Impresión */}
        {ticket && (
          <section className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-2xs sm:p-6 print:border-slate-300 print:shadow-none">
            <div className="mb-5 flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <span className="inline-block rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                  Billete válido
                </span>
                <h2 className="mt-2 text-lg font-bold text-slate-900">
                  {ticket.trip?.origin} → {ticket.trip?.destination}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Localizador:{" "}
                  <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                    {ticket.booking?.locator_code}
                  </span>
                </p>
              </div>

              <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row print:hidden">
                <button
                  type="button"
                  onClick={handlePrintTicket}
                  className="inline-flex h-10 items-center justify-center rounded-lg bg-slate-900 px-4 text-xs font-semibold text-white transition hover:bg-slate-800"
                >
                  Imprimir billete
                </button>
                <button
                  type="button"
                  onClick={handleGoHome}
                  className="inline-flex h-10 items-center justify-center rounded-lg bg-emerald-700 px-4 text-xs font-semibold text-white transition hover:bg-emerald-800"
                >
                  ← Volver al inicio
                </button>
              </div>
            </div>

            <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <dt className="text-xs text-slate-500">Operador</dt>
                <dd className="mt-0.5 font-semibold text-slate-900">
                  {ticket.trip?.operator_name || ticket.trip?.operator || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Pasajero</dt>
                <dd className="mt-0.5 font-semibold text-slate-900">
                  {ticket.passengerName ||
                    ticket.booking?.passenger_name ||
                    "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Método de pago</dt>
                <dd className="mt-0.5 font-semibold uppercase text-slate-900">
                  {ticket.booking?.payment_method || paymentMethod}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Importe</dt>
                <dd className="mt-0.5 font-bold text-slate-900 tabular-nums">
                  {formatPriceEuros(ticket.booking || ticket.trip)}
                </dd>
              </div>
            </dl>
          </section>
        )}

        {/* Listado de trayectos */}
        <section className="space-y-3 print:hidden">
          {trips.map((trip) => (
            <TripCard key={trip.id} trip={trip} onSelect={handleSelectTrip} />
          ))}
        </section>
      </main>
    </div>
  );
}
