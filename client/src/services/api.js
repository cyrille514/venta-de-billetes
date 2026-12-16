const rawApiUrl = (import.meta.env.VITE_API_URL || "http://localhost:4000/api")
  .trim()
  .replace(/\/+$/, "");

const API_URL = rawApiUrl.endsWith("/api") ? rawApiUrl : `${rawApiUrl}/api`;

async function parseJsonSafe(res) {
  return res.json().catch(() => ({}));
}

export async function fetchTrips(filters = {}) {
  const cleanParams = {};

  if (filters.origin && String(filters.origin).trim()) {
    cleanParams.origin = String(filters.origin).trim();
  }
  if (filters.destination && String(filters.destination).trim()) {
    cleanParams.destination = String(filters.destination).trim();
  }
  if (filters.transportType && String(filters.transportType).trim()) {
    const type = String(filters.transportType).trim();
    cleanParams.transportType = type;
    cleanParams.transport_type = type;
  }

  const params = new URLSearchParams(cleanParams);
  const queryString = params.toString();
  const url = queryString
    ? `${API_URL}/trips?${queryString}`
    : `${API_URL}/trips`;

  const res = await fetch(url);
  const data = await parseJsonSafe(res);
  if (!res.ok) throw new Error(data.error || "Error al buscar trayectos");
  return data;
}

export async function bookTrip(payload) {
  const res = await fetch(`${API_URL}/bookings`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) throw new Error(data.error || "Error al crear la reserva");
  return data;
}

export async function createCheckoutSession(payload) {
  const res = await fetch(`${API_URL}/payments/create-checkout-session`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) {
    throw new Error(data.error || "Error al iniciar el pago en línea");
  }
  return data;
}

export async function verifyPaymentSession(queryString) {
  const res = await fetch(`${API_URL}/payments/verify-session?${queryString}`);
  const data = await parseJsonSafe(res);
  if (!res.ok) throw new Error(data.error || "Error al verificar el pago");
  return data;
}

export async function loginRequest(credentials) {
  const res = await fetch(`${API_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(credentials),
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) throw new Error(data.error || "Error al iniciar sesión");
  return data;
}

export async function fetchDashboardSummary(token, days = 30) {
  const res = await fetch(`${API_URL}/dashboard/summary?days=${days}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) throw new Error(data.error || "Error al cargar estadísticas");
  return data;
}

export async function fetchBookingsList(token) {
  const res = await fetch(`${API_URL}/bookings`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) {
    throw new Error(data.error || "Error al cargar las reservas");
  }
  return data;
}

export async function refundBookingRequest(bookingId, token) {
  const res = await fetch(`${API_URL}/payments/${bookingId}/refund`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) {
    throw new Error(data.error || "Error al reembolsar el billete");
  }
  return data;
}
