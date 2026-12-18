import { Link } from "@tanstack/react-router";

export function Logo({ className = "", showWord = true }) {
  return (
    <Link to="/" className={`group inline-flex items-center gap-2.5 ${className}`} aria-label="HeartSync AI home">
      <span className="relative grid h-9 w-9 place-items-center rounded-2xl bg-brand-gradient shadow-lg shadow-brand-purple/30 transition-transform duration-300 group-hover:scale-105">
        <svg viewBox="0 0 24 24" className="h-5 w-5 text-white" fill="currentColor" aria-hidden="true">
          <path d="M12 21s-7.5-4.6-9.4-9.1C1.3 8.4 3.3 4.9 6.7 4.4c2-.3 3.8.6 5.3 2.4 1.5-1.8 3.3-2.7 5.3-2.4 3.4.5 5.4 4 4.1 7.5C19.5 16.4 12 21 12 21Z" />
        </svg>
        <span className="absolute inset-0 rounded-2xl bg-white/20 opacity-0 transition-opacity group-hover:opacity-100" />
      </span>
      {showWord && (
        <span className="text-[1.05rem] font-extrabold tracking-tight">
          HeartSync<span className="text-gradient"> AI</span>
        </span>
      )}
    </Link>
  );
}

export default Logo;