const rawApiUrl = (import.meta.env.VITE_API_URL || "http://localhost:4000/api")
  .trim()
  .replace(/\/+$/, "");

const API_URL = rawApiUrl.endsWith("/api") ? rawApiUrl : `${rawApiUrl}/api`;

async function parseJsonSafe(res) {
  return res.json().catch(() => ({}));
}

function buildAuthHeaders(token, extraHeaders = {}) {
  const headers = { ...extraHeaders };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function requestJson(path, options = {}, fallbackError) {
  const res = await fetch(`${API_URL}${path}`, options);
  const data = await parseJsonSafe(res);

  if (!res.ok) {
    const err = new Error(data.error || fallbackError);
    err.status = res.status;
    err.code = data.code;
    err.data = data;
    throw err;
  }

  return data;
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
  const path = queryString ? `/trips?${queryString}` : "/trips";

  return requestJson(path, {}, "Error al buscar trayectos");
}

export async function bookTrip(payload, token = null) {
  return requestJson(
    "/bookings",
    {
      method: "POST",
      headers: buildAuthHeaders(token, { "Content-Type": "application/json" }),
      body: JSON.stringify(payload),
    },
    "Error al crear la reserva",
  );
}

export async function createCheckoutSession(payload, token = null) {
  return requestJson(
    "/payments/create-checkout-session",
    {
      method: "POST",
      headers: buildAuthHeaders(token, { "Content-Type": "application/json" }),
      body: JSON.stringify(payload),
    },
    "Error al iniciar el pago en línea",
  );
}

export async function verifyPaymentSession(queryString, token = null) {
  const normalizedQuery = String(queryString || "").replace(/^\?/, "");
  return requestJson(
    `/payments/verify-session?${normalizedQuery}`,
    {
      headers: buildAuthHeaders(token),
    },
    "Error al verificar el pago",
  );
}

export async function loginRequest(credentials) {
  return requestJson(
    "/auth/login",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(credentials),
    },
    "Error al iniciar sesión",
  );
}

export async function fetchDashboardSummary(token, days = 30) {
  return requestJson(
    `/dashboard/summary?days=${encodeURIComponent(days)}`,
    {
      headers: buildAuthHeaders(token),
    },
    "Error al cargar estadísticas",
  );
}

export async function fetchBookingsList(token) {
  return requestJson(
    "/bookings",
    {
      headers: buildAuthHeaders(token),
    },
    "Error al cargar las reservas",
  );
}

export async function refundBookingRequest(bookingId, token) {
  return requestJson(
    `/payments/${encodeURIComponent(bookingId)}/refund`,
    {
      method: "POST",
      headers: buildAuthHeaders(token, { "Content-Type": "application/json" }),
    },
    "Error al reembolsar el billete",
  );
}
