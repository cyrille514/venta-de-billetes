const LANGUAGES = [
  { code: "es", label: "ES", name: "Español" },
  { code: "fr", label: "FR", name: "Français" },
  { code: "en", label: "EN", name: "English" },
];

export function LanguageSelector({ value, onChange }) {
  return (
    <div
      role="group"
      aria-label="Language selection"
      className="inline-flex shrink-0 items-center rounded-xl border border-gray-400 bg-white p-0.5"
    >
      {LANGUAGES.map((lang) => {
        const active = value === lang.code;
        return (
          <button
            key={lang.code}
            type="button"
            onClick={() => onChange(lang.code)}
            title={lang.name}
            aria-pressed={active}
            className={[
              "rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors",
              active
                ? "bg-indigo-600 text-white"
                : "text-slate-700 hover:bg-slate-100",
            ].join(" ")}
          >
            {lang.label}
          </button>
        );
      })}
    </div>
  );
}

export default LanguageSelector;
