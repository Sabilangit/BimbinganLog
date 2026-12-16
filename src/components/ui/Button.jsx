const variants = {
  primary: 'bg-primary text-white hover:bg-primary-dark',
  secondary: 'bg-surface text-ink border border-border hover:bg-background',
  danger: 'bg-danger text-white hover:bg-red-700',
  text: 'bg-transparent text-primary hover:underline px-1',
};

/** Maksimal 1 tombol primary per layar (DESIGN_SYSTEM §04). */
export default function Button({ variant = 'primary', loading = false, icon: Icon, children, className = '', disabled, type = 'button', ...rest }) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-button px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`}
      {...rest}
    >
      {loading ? <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden /> : Icon && <Icon size={18} />}
      {children}
    </button>
  );
}
