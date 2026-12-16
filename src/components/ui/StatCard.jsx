export default function StatCard({ label, value, icon: Icon, tone = 'primary', hint }) {
  const tones = { primary: 'bg-blue-50 text-primary', success: 'bg-green-50 text-success', warning: 'bg-amber-50 text-amber-700', danger: 'bg-red-50 text-danger', info: 'bg-sky-50 text-info' };
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-card border border-border bg-surface p-4 shadow-sm sm:gap-4">
      {Icon && <span className={`flex size-10 shrink-0 items-center justify-center rounded-button sm:size-12 ${tones[tone]}`}><Icon /></span>}
      <div className="min-w-0 flex-1">
        <p className="truncate text-xl font-bold leading-7 sm:text-2xl sm:leading-8">{value}</p>
        <p className="truncate text-xs text-muted sm:text-sm">{label}</p>
        {hint && <p className="truncate text-xs text-muted">{hint}</p>}
      </div>
    </div>
  );
}
