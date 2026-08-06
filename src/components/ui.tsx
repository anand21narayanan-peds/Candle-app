import Link from "next/link";

export function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <section className={`card ${className}`}>{children}</section>;
}

export function CardTitle({
  emoji,
  children,
  href,
  action,
}: {
  emoji?: string;
  children: React.ReactNode;
  href?: string;
  action?: string;
}) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-3">
      <h2 className="flex items-baseline gap-2 text-sm font-semibold tracking-wide text-muted uppercase">
        {emoji && <span aria-hidden="true">{emoji}</span>}
        {children}
      </h2>
      {href && (
        <Link href={href} className="shrink-0 text-sm text-flame hover:underline">
          {action ?? "Open"}
        </Link>
      )}
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-sm text-faint">
      {children}
    </p>
  );
}

export function Stat({
  value,
  label,
  hint,
}: {
  value: React.ReactNode;
  label: string;
  hint?: string;
}) {
  return (
    <div className="rounded-xl border border-line bg-black/20 px-3 py-3 text-center">
      <div className="text-2xl leading-tight font-semibold text-flame">{value}</div>
      <div className="mt-0.5 text-xs text-muted">{label}</div>
      {hint && <div className="text-[0.68rem] text-faint">{hint}</div>}
    </div>
  );
}

export function PageTitle({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: React.ReactNode;
}) {
  return (
    <div className="mb-5">
      <h1 className="font-serif text-2xl">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
    </div>
  );
}
