import { useId } from 'react';
import { Field, fieldClass } from './Input.jsx';

export default function Select({ label, error, hint, options = [], placeholder, required, className = '', ...rest }) {
  const id = useId();
  return (
    <Field label={label} error={error} hint={hint} id={id} required={required}>
      <select id={id} aria-invalid={!!error} className={`${fieldClass(error)} ${className}`} {...rest}>
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((o) => {
          const opt = typeof o === 'string' ? { value: o, label: o } : o;
          return <option key={opt.value} value={opt.value}>{opt.label}</option>;
        })}
      </select>
    </Field>
  );
}
