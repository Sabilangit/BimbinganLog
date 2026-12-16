export default function ProgressBar({ value = 0, label, showValue = true }) {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="flex items-center gap-3">
      <div
        role="progressbar"
        aria-valuenow={v}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label || 'Progress'}
        className="h-2 flex-1 overflow-hidden rounded-full bg-border"
      >
        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${v}%` }} />
      </div>
      {showValue && <span className="w-10 text-right text-sm font-semibold">{v}%</span>}
    </div>
  );
}
