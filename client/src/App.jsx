import { useEffect, useState } from "react";
import {
  fetchTrips,
  bookTrip,
  createCheckoutSession,
  verifyPaymentSession,
  loginRequest,
  fetchDashboardSummary,
} from "./services/api";
import { SearchForm } from "./components/SearchForm";
import { TripCard } from "./components/TripCard";

const rawApiUrl = (import.meta.env.VITE_API_URL || "http://localhost:4000")
  .trim()
  .replace(/\/$/, "");

const API_BASE_URL = rawApiUrl.endsWith("/api")
  ? rawApiUrl.slice(0, -4)
  : rawApiUrl;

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
      const res = await fetch(`${API_BASE_URL}/api/bookings`, {
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });
      if (!res.ok) {
        setBookings([]);
        return;
      }
      const data = await res.json();
      setBookings(data.bookings || []);
    } catch {
      setBookings([]);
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
      const res = await fetch(
        `${API_BASE_URL}/api/payments/${bookingId}/refund`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Error al reembolsar el billete");
      }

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
    <div className="min-h-screen overflow-x-hidden bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white print:hidden">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-4">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleGoHome}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
            >
              ← Volver
            </button>
            <div>
              <h1 className="text-xl font-extrabold text-indigo-600">
                Rail & Bus Tickets
              </h1>
              <p className="text-xs text-slate-500">
                Reserva de billetes, pago en línea y panel de control
              </p>
            </div>
          </div>
          {token ? (
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium transition hover:bg-slate-100"
            >
              Cerrar sesión
            </button>
          ) : (
            <form
              onSubmit={handleLogin}
              className="flex flex-wrap items-center gap-2"
            >
              <input
                type="email"
                required
                placeholder="Correo operador"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
              />
              <input
                type="password"
                required
                placeholder="Contraseña"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
              />
              <button
                type="submit"
                className="rounded-lg bg-slate-900 px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                Entrar
              </button>
            </form>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8">
        {error && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 print:hidden">
            <span>{error}</span>
            <button
              type="button"
              onClick={handleGoHome}
              className="rounded-lg border border-red-300 bg-white px-3 py-1 text-xs font-semibold text-red-700 transition hover:bg-red-100"
            >
              ← Volver
            </button>
          </div>
        )}

        {summary && (
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 print:hidden">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="text-xs font-medium text-slate-500">
                Ingresos netos (30d)
              </p>
              <p className="mt-1 text-2xl font-extrabold text-slate-900">
                {(summary.kpis.netRevenueCents / 100).toFixed(2)} €
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="text-xs font-medium text-slate-500">
                Billetes vendidos
              </p>
              <p className="mt-1 text-2xl font-extrabold text-slate-900">
                {summary.kpis.ticketsSold}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="text-xs font-medium text-slate-500">Reembolsos</p>
              <p className="mt-1 text-2xl font-extrabold text-slate-900">
                {(summary.kpis.refundedCents / 100).toFixed(2)} €
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="text-xs font-medium text-slate-500">
                Tren vs Bus (billetes)
              </p>
              <p className="mt-1 text-sm font-bold text-slate-900">
                Tren: {summary.breakdownByTransport.train.ticketsSold} · Bus:{" "}
                {summary.breakdownByTransport.bus.ticketsSold}
              </p>
            </div>
          </section>
        )}

        {token && bookings.length > 0 && (
          <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm print:hidden">
            <h2 className="mb-3 text-sm font-bold text-slate-900">
              Reservas recientes y reembolsos
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3">Localizador</th>
                    <th className="py-2 pr-3">Pasajero</th>
                    <th className="py-2 pr-3">Trayecto</th>
                    <th className="py-2 pr-3">Importe</th>
                    <th className="py-2 pr-3">Estado</th>
                    <th className="py-2 text-right">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bookings.map((b) => {
                    const isRefunded =
                      b.status === "refunded" ||
                      b.payment_status === "refunded";
                    const canRefund =
                      !isRefunded &&
                      (b.status === "confirmed" ||
                        b.payment_status === "succeeded");

                    return (
                      <tr key={b.id}>
                        <td className="py-2.5 pr-3 font-mono font-bold text-slate-900">
                          {b.locator_code}
                        </td>
                        <td className="py-2.5 pr-3 text-slate-700">
                          {b.passenger_name}
                        </td>
                        <td className="py-2.5 pr-3 text-slate-700">
                          {b.origin} → {b.destination}
                        </td>
                        <td className="py-2.5 pr-3 font-semibold text-slate-900">
                          {formatPriceEuros(b)}
                        </td>
                        <td className="py-2.5 pr-3">
                          <span
                            className={`inline-block rounded px-2 py-0.5 font-semibold ${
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
                        <td className="py-2.5 text-right">
                          {canRefund ? (
                            <button
                              type="button"
                              disabled={refundingId === b.id}
                              onClick={() => handleRefund(b.id)}
                              className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:opacity-50"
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

        <div className="print:hidden">
          <SearchForm key={searchResetKey} onSearch={loadTrips} />
        </div>

        {/* Étape 1 : Formulaire passager + sélection du moyen de paiement */}
        {selectedTrip && (
          <div className="space-y-4 rounded-xl border border-indigo-200 bg-indigo-50/60 p-4 sm:p-5 print:hidden">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-bold text-slate-900">
                  Reservar: {selectedTrip.origin} → {selectedTrip.destination}
                </p>
                <p className="text-xs text-slate-600">
                  Importe total:{" "}
                  <strong>{formatPriceEuros(selectedTrip)}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={handleGoHome}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                ← Volver
              </button>
            </div>

            <form onSubmit={handleBooking} className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  placeholder="Nombre del pasajero"
                  value={passengerName}
                  onChange={(e) => setPassengerName(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <input
                  type="email"
                  required
                  placeholder="Correo del pasajero"
                  value={passengerEmail}
                  onChange={(e) => setPassengerEmail(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Selecciona tu método de pago en línea
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {PAYMENT_METHODS.map((method) => {
                    const active = paymentMethod === method.id;
                    return (
                      <button
                        key={method.id}
                        type="button"
                        onClick={() => setPaymentMethod(method.id)}
                        className={`flex items-center justify-between rounded-xl border p-3 text-left text-sm transition ${
                          active
                            ? "border-indigo-600 bg-white font-semibold text-indigo-900 ring-2 ring-indigo-200"
                            : "border-slate-200 bg-white/80 text-slate-700 hover:bg-white"
                        }`}
                      >
                        <span>{method.label}</span>
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                          {method.badge}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
                >
                  Continuar al pago ({formatPriceEuros(selectedTrip)})
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Étape 2 : Réservation créée et paiement en ligne */}
        {pendingBooking && (
          <div className="space-y-4 rounded-xl border border-amber-300 bg-amber-50/70 p-4 sm:p-5 print:hidden">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-bold text-slate-900">
                  Reserva creada — Localizador:{" "}
                  <span className="font-mono">
                    {pendingBooking.booking?.locator_code}
                  </span>
                </p>
                <p className="text-xs text-slate-600">
                  {pendingBooking.trip?.origin} →{" "}
                  {pendingBooking.trip?.destination} · Pasajero:{" "}
                  {pendingBooking.passengerName} (
                  {pendingBooking.passengerEmail})
                </p>
              </div>
              <button
                type="button"
                onClick={handleGoHome}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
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
                    className={`flex items-center justify-between rounded-xl border p-3 text-left text-sm transition ${
                      active
                        ? "border-indigo-600 bg-white font-semibold text-indigo-900 ring-2 ring-indigo-200"
                        : "border-slate-200 bg-white/80 text-slate-700 hover:bg-white"
                    }`}
                  >
                    <span>{method.label}</span>
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                      {method.badge}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <span className="text-base font-extrabold text-slate-900">
                Total a pagar:{" "}
                {formatPriceEuros(
                  pendingBooking.booking || pendingBooking.trip,
                )}
              </span>
              <button
                type="button"
                disabled={paying}
                onClick={handleOnlinePayment}
                className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
              >
                {paying ? "Procesando pago..." : "Pagar ahora en línea"}
              </button>
            </div>
          </div>
        )}

        {/* Étape 3 : Billet confirmé + Impression */}
        {ticket && (
          <section className="rounded-xl border border-emerald-300 bg-white p-5 shadow-sm print:border-slate-400 print:shadow-none">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
              <div>
                <span className="inline-block rounded-md bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800">
                  BILLETE VÁLIDO
                </span>
                <h2 className="mt-2 text-lg font-extrabold text-slate-900">
                  {ticket.trip?.origin} → {ticket.trip?.destination}
                </h2>
                <p className="text-xs text-slate-500">
                  Localizador:{" "}
                  <span className="font-mono text-sm font-bold text-slate-900">
                    {ticket.booking?.locator_code}
                  </span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 print:hidden">
                <button
                  type="button"
                  onClick={handlePrintTicket}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
                >
                  Imprimir billete
                </button>
                <button
                  type="button"
                  onClick={handleGoHome}
                  className="rounded-lg bg-emerald-700 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-emerald-800"
                >
                  ← Volver al inicio
                </button>
              </div>
            </div>

            <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <dt className="text-xs text-slate-500">Operador</dt>
                <dd className="font-semibold text-slate-900">
                  {ticket.trip?.operator_name || ticket.trip?.operator || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Pasajero</dt>
                <dd className="font-semibold text-slate-900">
                  {ticket.passengerName ||
                    ticket.booking?.passenger_name ||
                    "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Método de pago</dt>
                <dd className="font-semibold uppercase text-slate-900">
                  {ticket.booking?.payment_method || paymentMethod}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Importe</dt>
                <dd className="font-extrabold text-slate-900">
                  {formatPriceEuros(ticket.booking || ticket.trip)}
                </dd>
              </div>
            </dl>
          </section>
        )}

        <section className="space-y-3 print:hidden">
          {trips.map((trip) => (
            <TripCard key={trip.id} trip={trip} onSelect={handleSelectTrip} />
          ))}
        </section>
      </main>
    </div>
  );
}
