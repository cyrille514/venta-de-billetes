export function Icon({ name, className = "h-4 w-4 shrink-0" }) {
  switch (name) {
    case "train":
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          className={className}
          aria-hidden="true"
        >
          <rect x="5" y="3" width="14" height="15" rx="3" />
          <path d="M5 13h14M8 21l2-3M16 21l-2-3M9 16h.01M15 16h.01" />
        </svg>
      );
    case "bus":
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          className={className}
          aria-hidden="true"
        >
          <rect x="4" y="4" width="16" height="14" rx="2.5" />
          <path d="M4 12h16M7 18v2M17 18v2M7.5 15h.01M16.5 15h.01" />
        </svg>
      );
    case "arrow-right":
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          className={className}
          aria-hidden="true"
        >
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      );
    default:
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          className={className}
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
      );
  }
}
