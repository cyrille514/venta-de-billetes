export default function Card({
  title,
  subtitle,
  badge,
  actions,
  children,
  className = "",
  bodyClassName = "p-4 sm:p-6",
}) {
  return (
    <section
      className={[
        "min-w-0 rounded-2xl border border-slate-200 bg-white shadow-xs",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {(title || subtitle || badge || actions) && (
        <div className="flex flex-col gap-3 border-b border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {title && (
                <h2 className="text-base font-semibold tracking-tight text-slate-900 sm:text-lg">
                  {title}
                </h2>
              )}
              {badge}
            </div>
            {subtitle && (
              <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                {subtitle}
              </p>
            )}
          </div>
          {actions && (
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {actions}
            </div>
          )}
        </div>
      )}
      <div className={["min-w-0", bodyClassName].filter(Boolean).join(" ")}>
        {children}
      </div>
    </section>
  );
}
