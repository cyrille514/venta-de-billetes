const rawApiUrl = (
  import.meta.env.VITE_API_URL || "http://localhost:4000/api"
)
  .trim()
  .replace(/\/$/, "");

export const API_ROOT = rawApiUrl.endsWith("/api")
  ? rawApiUrl.slice(0, -4)
  : rawApiUrl;

const API_URL = `${API_ROOT}/api`;  export async function fetchTrips(filters = {}) { const params = new URLSearchParams(filters); const res = await fetch(`${API_URL}/trips?${params.toString()}`); const data = await res.json(); if (!res.ok) throw new Error(data.error \vert{}\vert{} "Error al buscar trayectos"); return data; }  export async function bookTrip(payload) { const res = await fetch(`${API_URL}/bookings`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Error al crear la reserva");
  return data;
}

export async function createCheckoutSession(payload) {
  const res = await fetch(`${API_URL}/payments/create-checkout-session`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload), }); const data = await res.json(); if (!res.ok) throw new Error(data.error \vert{}\vert{} "Error al iniciar el pago en línea"); return data; }  export async function verifyPaymentSession(queryString) { const res = await fetch(`${API_URL}/payments/verify-session?${queryString}`); const data = await res.json(); if (!res.ok) throw new Error(data.error \vert{}\vert{} "Error al verificar el pago"); return data; }  export async function loginRequest(credentials) { const res = await fetch(`${API_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(credentials),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Error al iniciar sesión");
  return data;
}

export async function fetchDashboardSummary(token, days = 30) {
  const res = await fetch(`${API_URL}/dashboard/summary?days=${days}`, {
    headers: { Authorization: `Bearer ${token}` }, }); const data = await res.json(); if (!res.ok) throw new Error(data.error \vert{}\vert{} "Error al cargar estadísticas"); return data; }  export async function fetchBookingsList(token) { const res = await fetch(`${API_URL}/bookings`, {
    headers: { Authorization: `Bearer ${token}` }, }); const data = await res.json().catch(() => ({})); if (!res.ok) { throw new Error(data.error \vert{}\vert{} "Error al cargar las reservas"); } return data; }  export async function refundBookingRequest(bookingId, token) { const res = await fetch(`${API_URL}/payments/${bookingId}/refund`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`,
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || "Error al reembolsar el billete");
  }
  return data;
}
