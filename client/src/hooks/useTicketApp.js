import { useCallback, useEffect, useRef, useState } from "react";
import {
  fetchTrips,
  bookTrip,
  createCheckoutSession,
  verifyPaymentSession,
  loginRequest,
  fetchDashboardSummary,
  fetchBookingsList,
  refundBookingRequest,
} from "../services/api";

export const PAYMENT_METHODS = [
  { id: "card", label: "Tarjeta (Crédito / Débito)", badge: "Stripe" },
  { id: "bizum", label: "Bizum", badge: "Móvil ES" },
  { id: "wallet", label: "Apple Pay / Google Pay", badge: "Express" },
];

function applyClientTripFilters(list, filters = {}) {
  if (!Array.isArray(list)) return [];

  const originQuery = (filters.origin || "").trim().toLowerCase();
  const destinationQuery = (filters.destination || "").trim().toLowerCase();
  const transportQuery = (filters.transportType || "").trim().toLowerCase();

  return list.filter((trip) => {
    const tripOrigin = String(trip.origin || "").toLowerCase();
    const tripDestination = String(trip.destination || "").toLowerCase();
    const tripTransport = String(
      trip.transport_type || trip.transportType || trip.type || "",
    ).toLowerCase();

    if (originQuery && !tripOrigin.includes(originQuery)) {
      return false;
    }
    if (destinationQuery && !tripDestination.includes(destinationQuery)) {
      return false;
    }
    if (
      (transportQuery === "bus" || transportQuery === "train") &&
      tripTransport !== transportQuery
    ) {
      return false;
    }
    return true;
  });
}

export function useTicketApp() {
  const [trips, setTrips] = useState([]);
  const [selectedTrip, setSelectedTrip] = useState(null);
  const [passengerName, setPassengerName] = useState("");
  const [passengerEmail, setPassengerEmail] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("card");
  const [pendingBooking, setPendingBooking] = useState(null);
  const [creatingBooking, setCreatingBooking] = useState(false);
  const [paying, setPaying] = useState(false);
  const [ticket, setTicket] = useState(null);
  const [error, setError] = useState("");
  const [searchResetKey, setSearchResetKey] = useState(0);

  const [token, setToken] = useState(() => localStorage.getItem("token") || "");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);
  const [summary, setSummary] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [refundingId, setRefundingId] = useState(null);

  const handledPaymentRef = useRef(false);

  const handleLogout = useCallback(() => {
    localStorage.removeItem("token");
    setToken("");
    setSummary(null);
    setBookings([]);
  }, []);

  const loadTrips = useCallback(async (filters = {}) => {
    try {
      setError("");
      const data = await fetchTrips(filters);
      const rawTrips = Array.isArray(data) ? data : data?.trips || [];
      setTrips(applyClientTripFilters(rawTrips, filters));
    } catch (err) {
      setError(err.message);
    }
  }, []);

  const loadBookings = useCallback(
    async (authToken) => {
      if (!authToken) {
        setBookings([]);
        return;
      }
      try {
        const data = await fetchBookingsList(authToken);
        setBookings(data.bookings || []);
      } catch (err) {
        setBookings([]);
        if (err?.status === 401) {
          handleLogout();
          setError("La sesión ha caducado. Vuelve a iniciar sesión.");
          return;
        }
        setError(err.message);
      }
    },
    [handleLogout],
  );

  const loadSummary = useCallback(
    async (authToken) => {
      if (!authToken) {
        setSummary(null);
        return;
      }
      try {
        const data = await fetchDashboardSummary(authToken, 30);
        setSummary(data);
      } catch (err) {
        setSummary(null);
        if (err?.status === 401) {
          handleLogout();
        }
      }
    },
    [handleLogout],
  );

  const refreshOperatorData = useCallback(
    async (authToken) => {
      if (!authToken) return;
      await Promise.all([loadSummary(authToken), loadBookings(authToken)]);
    },
    [loadSummary, loadBookings],
  );

  useEffect(() => {
    loadTrips();
    if (token) {
      refreshOperatorData(token);
    } else {
      setSummary(null);
      setBookings([]);
    }
  }, [token, loadTrips, refreshOperatorData]);

  useEffect(() => {
    if (handledPaymentRef.current) return;

    const params = new URLSearchParams(window.location.search);
    const paymentStatus = params.get("payment");
    const sessionId = params.get("session_id");
    const bookingId = params.get("bookingId");

    if (paymentStatus === "success" && (sessionId || bookingId)) {
      handledPaymentRef.current = true;
      (async () => {
        try {
          const query = sessionId
            ? `session_id=${encodeURIComponent(sessionId)}`
            : `bookingId=${encodeURIComponent(bookingId)}`;
          const verified = await verifyPaymentSession(query);
          if (verified.ticket) {
            setTicket(verified.ticket);
            await loadTrips();
            if (token) {
              await refreshOperatorData(token);
            }
          }
        } catch (err) {
          setError(err.message);
        } finally {
          window.history.replaceState({}, "", window.location.pathname);
        }
      })();
    } else if (paymentStatus === "cancelled") {
      handledPaymentRef.current = true;
      setError("El pago en línea fue cancelado. Puedes intentarlo de nuevo.");
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, [token, loadTrips, refreshOperatorData]);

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
      await refreshOperatorData(token);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (loggingIn) return;
    setLoggingIn(true);
    try {
      setError("");
      const data = await loginRequest({ email, password });
      localStorage.setItem("token", data.token);
      setToken(data.token);
      setEmail("");
      setPassword("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoggingIn(false);
    }
  };

  const handleSelectTrip = (trip) => {
    setTicket(null);
    setPendingBooking(null);
    setError("");
    setSelectedTrip(trip);
  };

  const handleBooking = async (e) => {
    e.preventDefault();
    if (!selectedTrip || creatingBooking) return;
    setCreatingBooking(true);

    try {
      setError("");
      const result = await bookTrip({
        tripId: selectedTrip.id,
        passengerName: passengerName.trim(),
        passengerEmail: passengerEmail.trim(),
        seatsCount: 1,
      });

      const createdBooking = result.booking || result;
      const tripData = result.trip || selectedTrip;

      if (createdBooking.status === "confirmed") {
        setTicket({
          booking: createdBooking,
          trip: tripData,
          passengerName,
          passengerEmail,
        });
        setPendingBooking(null);
      } else {
        setPendingBooking({
          booking: createdBooking,
          trip: tripData,
          passengerName,
          passengerEmail,
          paymentMethod,
        });
      }

      setSelectedTrip(null);
      await loadTrips();
      if (token) {
        await refreshOperatorData(token);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setCreatingBooking(false);
    }
  };

  const handleOnlinePayment = async () => {
    if (!pendingBooking || paying) return;

    if (pendingBooking.booking?.status === "confirmed") {
      setTicket({
        booking: pendingBooking.booking,
        trip: pendingBooking.trip,
        passengerName: pendingBooking.passengerName,
        passengerEmail: pendingBooking.passengerEmail,
      });
      setPendingBooking(null);
      return;
    }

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
        await refreshOperatorData(token);
      }
    } catch (err) {
      if (err?.status === 409) {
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
        setPendingBooking(null);
        if (token) {
          await refreshOperatorData(token);
        }
        return;
      }
      setError(err.message);
    } finally {
      setPaying(false);
    }
  };

  const handleRefund = async (bookingId) => {
    if (!token || !bookingId || refundingId) return;
    setRefundingId(bookingId);
    setError("");

    try {
      await refundBookingRequest(bookingId, token);
      await Promise.all([refreshOperatorData(token), loadTrips()]);
    } catch (err) {
      if (err?.status === 401) {
        handleLogout();
        setError("La sesión ha caducado. Vuelve a iniciar sesión.");
        return;
      }
      if (err?.status === 409) {
        await Promise.all([refreshOperatorData(token), loadTrips()]);
      }
      setError(err.message);
    } finally {
      setRefundingId(null);
    }
  };

  const handlePrintTicket = () => {
    window.print();
  };

  return {
    trips,
    selectedTrip,
    passengerName,
    setPassengerName,
    passengerEmail,
    setPassengerEmail,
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
    handleBooking,
    handleOnlinePayment,
    handleRefund,
    handlePrintTicket,
  };
}
