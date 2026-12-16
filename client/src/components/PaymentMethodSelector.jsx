import { Badge } from "./ui/Feedback";

export function PaymentMethodSelector({
  methods = [],
  value,
  onChange,
  title = "Método de pago en línea",
}) {
  return (
    <div className="min-w-0">
      {title && (
        <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
          {title}
        </p>
      )}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        {methods.map((method) => {
          const active = value === method.id;
          return (
            <button
              key={method.id}
              type="button"
              onClick={() => onChange && onChange(method.id)}
              className={`flex min-w-0 items-center justify-between gap-2 rounded-xl border p-3.5 text-left text-sm transition ${
                active
                  ? "border-indigo-600 bg-indigo-50/40 font-semibold text-slate-900 ring-2 ring-indigo-600/15"
                  : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
              }`}
            >
              <span className="truncate">{method.label}</span>
              <Badge tone={active ? "info" : "neutral"}>{method.badge}</Badge>
            </button>
          );
        })}
      </div>
    </div>
  );
}
