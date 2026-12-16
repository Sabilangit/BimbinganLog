import { useId, useState } from 'react';
import { IconEye, IconEyeOff } from './icons.jsx';

export const fieldClass = (error) =>
  `w-full rounded-button border bg-surface px-3 min-h-11 text-sm text-ink placeholder:text-muted focus-visible:outline-2 focus-visible:outline-primary ${error ? 'border-danger' : 'border-border'}`;

/** Field: label di atas, error di bawah (DESIGN_SYSTEM §04). */
export function Field({ label, error, hint, id, required, children }) {
  return (
    <div className="flex flex-col gap-1">
      {label && (
        <label htmlFor={id} className="text-sm font-medium">
          {label}{required && <span className="text-danger"> *</span>}
        </label>
      )}
      {children}
      {hint && !error && <p className="text-xs text-muted">{hint}</p>}
      {error && <p id={`${id}-error`} role="alert" className="text-xs text-danger">{error}</p>}
    </div>
  );
}

export default function Input({ label, error, hint, type = 'text', icon: Icon, className = '', required, ...rest }) {
  const id = useId();
  const [show, setShow] = useState(false);
  const isPassword = type === 'password';
  return (
    <Field label={label} error={error} hint={hint} id={id} required={required}>
      <div className="relative">
        {Icon && <Icon size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />}
        <input
          id={id}
          type={isPassword && show ? 'text' : type}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`${fieldClass(error)} ${Icon ? 'pl-10' : ''} ${isPassword ? 'pr-11' : ''} ${className}`}
          {...rest}
        />
        {isPassword && (
          <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Sembunyikan password' : 'Tampilkan password'} className="absolute right-1 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center text-muted hover:text-ink">
            {show ? <IconEyeOff size={18} /> : <IconEye size={18} />}
          </button>
        )}
      </div>
    </Field>
  );
}
