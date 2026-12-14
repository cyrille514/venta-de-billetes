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
  .replace(/\/\$/, "");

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

      if (data
