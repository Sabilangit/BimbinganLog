export function Avatar({ name = '', size = 40 }) {
  const initials = name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  return (
    <span style={{ width: size, height: size }} aria-hidden className="flex shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
      {initials}
    </span>
  );
}

/** details: [{ label, value }] */
export default function ProfileCard({ name, subtitle, details = [], action }) {
  return (
    <section className="rounded-card border border-border bg-surface p-6 shadow-sm">
      <div className="flex items-center gap-4">
        <Avatar name={name} size={64} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-xl font-bold">{name}</h2>
          {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
        </div>
        {action}
      </div>
      {details.length > 0 && (
        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          {details.map((d) => (
            <div key={d.label}><dt className="text-xs text-muted">{d.label}</dt><dd className="text-sm font-medium">{d.value}</dd></div>
          ))}
        </dl>
      )}
    </section>
  );
}
