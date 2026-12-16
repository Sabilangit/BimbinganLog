export function EmptyState({ title = 'Belum ada data', description, action }) {
  return (
    <div role="status" className="flex flex-col items-center gap-2 rounded-card border border-dashed border-border bg-surface px-6 py-12 text-center">
      <p className="font-semibold">{title}</p>
      {description && <p className="max-w-sm text-sm text-muted">{description}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ message = 'Gagal memuat data.', onRetry }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-card border border-red-200 bg-red-50 px-6 py-8 text-center">
      <p className="font-semibold text-danger">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex min-h-11 items-center rounded-button border border-border bg-surface px-4 text-sm font-semibold text-ink hover:bg-background"
        >
          Coba lagi
        </button>
      )}
    </div>
  );
}

export default EmptyState;
