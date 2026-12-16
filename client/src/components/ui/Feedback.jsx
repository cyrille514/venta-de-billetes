import Button from "./Button";

const BADGE_STYLES = {
  neutral: "bg-slate-100 text-slate-700 ring-1 ring-slate-200",
  info: "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-600/20",
  success: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20",
  warning: "bg-amber-50 text-amber-800 ring-1 ring-amber-600/20",
  danger: "bg-rose-50 text-rose-700 ring-1 ring-rose-600/20",
};

export function Badge({ children, tone = "neutral", className = "" }) {
  return (
    <span
      className={[
        "inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium",
        BADGE_STYLES[tone] || BADGE_STYLES.neutral,
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </span>
  );
}

export function AlertBanner({
  message,
  tone = "danger",
  actionLabel,
  onAction,
}) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className={[
        "flex min-w-0 flex-col gap-3 rounded-xl border px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between",
        tone === "danger"
          ? "border-rose-200 bg-rose-50 text-rose-800"
          : "border-amber-200 bg-amber-50 text-amber-900",
      ].join(" ")}
    >
      <p className="min-w-0 break-words font-medium">{message}</p>
      {actionLabel && onAction && (
        <Button
          variant="secondary"
          size="sm"
          onClick={onAction}
          className="shrink-0"
        >
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
