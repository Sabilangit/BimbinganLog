import { useId } from 'react';
import { Field, fieldClass } from './Input.jsx';

export default function Textarea({ label, error, hint, rows = 4, required, className = '', ...rest }) {
  const id = useId();
  return (
    <Field label={label} error={error} hint={hint} id={id} required={required}>
      <textarea id={id} rows={rows} aria-invalid={!!error} className={`${fieldClass(error)} py-2 ${className}`} {...rest} />
    </Field>
  );
}
