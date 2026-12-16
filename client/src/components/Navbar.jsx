// client/src/components/Navbar.jsx
import { useState } from "react";

export default function Navbar({
  user,
  onLogin,
  onLogout,
  onNavigateHome,
  showBackButton = false,
}) {
  const [loginOpen, setLoginOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onLogin({ email, password });
      setLoginOpen(false);
      setPassword("");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex min-h-[68px] max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        {/* Identidad y botón volver */}
        <div className="flex min-w-0 items-center gap-3">
          {showBackButton && (
            <button
              type="button"
              onClick={onNavigateHome}
              className="inline-flex h-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50 hover:text-slate-900"
            >
              ← Volver
            </button>
          )}

          <div className="flex min-w-0 items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-xs font-bold tracking-tight text-white"
            >
              RB
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-base font-semibold tracking-tight text-slate-900 sm:text-lg">
                Rail &amp; Bus Tickets
              </h1>
              <p className="hidden truncate text-xs text-slate-500 sm:block">
                Reserva de billetes y gestión operativa
              </p>
            </div>
          </div>
        </div>

        {/* Acciones de sesión */}
        <div className="flex shrink-0 items-center gap-2.5">
          {user ? (
            <>
              <span className="hidden max-w-[180px] truncate text-xs font-medium text-slate-600 md:inline">
                {user.email}
              </span>
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-slate-900"
              >
                Cerrar sesión
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setLoginOpen((prev) => !prev)}
              aria-expanded={loginOpen}
              className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-slate-900"
            >
              {loginOpen ? "Cerrar" : "Acceso operador"}
            </button>
          )}
        </div>
      </div>

      {/* Panel desplegable de login operador */}
      {!user && loginOpen && (
        <div className="border-t border-slate-200 bg-slate-50/90 px-4 py-3.5 sm:px-6 lg:px-8">
          <form
            onSubmit={handleSubmit}
            className="mx-auto grid max-w-2xl grid-cols-1 gap-2.5 md:grid-cols-[1fr_1fr_auto]"
          >
            <input
              type="email"
              required
              autoComplete="email"
              placeholder="Correo operador"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-11 w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15"
            />
            <input
              type="password"
              required
              autoComplete="current-password"
              placeholder="Contraseña"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-11 w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15"
            />
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-11 items-center justify-center rounded-lg bg-indigo-600 px-5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Entrando..." : "Entrar"}
            </button>
          </form>
        </div>
      )}
    </header>
  );
}
