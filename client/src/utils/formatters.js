export function formatTime(isoDate) {
  if (!isoDate) return "--:--";
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "--:--";
  return date.toLocaleTimeString("es-ES", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatCents(cents, fallback = "—") {
  if (typeof cents !== "number" || Number.isNaN(cents)) return fallback;
  return `${(cents / 100).toFixed(2)} €`;
}

export function formatItemPrice(item, fallback = "—") {
  if (!item) return fallback;
  if (typeof item.total_amount_cents === "number") {
    return `${(item.total_amount_cents / 100).toFixed(2)} €`;
  }
  if (typeof item.price_cents === "number") {
    return `${(item.price_cents / 100).toFixed(2)} €`;
  }
  if (item.price != null && !Number.isNaN(Number(item.price))) {
    return `${Number(item.price).toFixed(2)} €`;
  }
  return fallback;
}
