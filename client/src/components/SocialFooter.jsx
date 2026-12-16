const SOCIAL_LINKS = [
  {
    name: "Instagram",
    href: "https://instagram.com",
    label: "Instagram",
  },
  {
    name: "Facebook",
    href: "https://facebook.com",
    label: "Facebook",
  },
  {
    name: "X / Twitter",
    href: "https://x.com",
    label: "X",
  },
  {
    name: "LinkedIn",
    href: "https://linkedin.com",
    label: "LinkedIn",
  },
];

export function SocialFooter({ followText, rightsText }) {
  return (
    <footer className="mt-10 border-t border-gray-400 bg-white print:hidden">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-6 text-xs text-slate-600 sm:flex-row sm:px-6 lg:px-8">
        <p className="text-center sm:text-left text-sm font-bold text-violet-500">
          © {new Date().getFullYear()} Ease-Viaje. {rightsText}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-end">
          <span className="mr-1 text-sm font-bold text-violet-500">
            {followText}:
          </span>
          {SOCIAL_LINKS.map((item) => (
            <a
              key={item.name}
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg border border-gray-400 bg-slate-50 px-3 py-1.5 font-medium text-green-500 transition-colors hover:bg-slate-100"
            >
              {item.label}
            </a>
          ))}
        </div>
      </div>
    </footer>
  );
}

export default SocialFooter;
