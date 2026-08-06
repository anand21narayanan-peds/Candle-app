export function Flame({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <g className="flicker">
        <path
          d="M32 8c7 7.6 10.5 13.1 10.5 17.8a10.5 10.5 0 1 1-21 0C21.5 21.1 25 15.6 32 8Z"
          fill="var(--color-flame)"
        />
        <path
          d="M32 18c3.4 3.9 5.2 6.7 5.2 9.1a5.2 5.2 0 1 1-10.4 0c0-2.4 1.8-5.2 5.2-9.1Z"
          fill="#fff3d6"
        />
      </g>
      <rect x="23" y="38" width="18" height="18" rx="4" fill="var(--color-ink)" />
      <rect x="23" y="38" width="18" height="5" rx="2.5" fill="#d9c8b8" />
    </svg>
  );
}
