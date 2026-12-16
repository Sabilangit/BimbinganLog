import { useId, useRef, useState } from 'react';
import { IconUpload, IconFile, IconX } from './icons.jsx';
import { Field } from './Input.jsx';

export const MAX_FILE_MB = 10;
const ALLOWED = ['.pdf', '.docx'];

/** Validasi dasar di klien (server wajib validasi ulang): PDF/DOCX, maks 10 MB. */
export function validateFile(file) {
  const ext = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
  if (!ALLOWED.includes(ext)) return 'Format file harus PDF atau DOCX.';
  if (file.size > MAX_FILE_MB * 1024 * 1024) return `Ukuran file maksimal ${MAX_FILE_MB} MB.`;
  return '';
}

export default function FileUpload({ label, hint = `PDF atau DOCX, maks ${MAX_FILE_MB} MB`, error, value, onChange, required }) {
  const id = useId();
  const ref = useRef(null);
  const [localError, setLocalError] = useState('');

  const pick = (file) => {
    if (!file) return;
    const msg = validateFile(file);
    setLocalError(msg);
    onChange?.(msg ? null : file);
  };

  return (
    <Field label={label} error={error || localError} hint={hint} id={id} required={required}>
      {value ? (
        <div className="flex items-center gap-3 rounded-button border border-border bg-surface p-3">
          <IconFile className="text-primary" />
          <span className="min-w-0 flex-1 truncate text-sm">{value.name}</span>
          <button type="button" aria-label="Hapus file" onClick={() => onChange?.(null)} className="text-muted hover:text-danger"><IconX size={18} /></button>
        </div>
      ) : (
        <button
          type="button"
          id={id}
          onClick={() => ref.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files[0]); }}
          className="flex min-h-28 flex-col items-center justify-center gap-1 rounded-button border-2 border-dashed border-border bg-surface text-sm text-muted hover:border-primary hover:text-primary"
        >
          <IconUpload />
          <span className="font-medium">Klik atau seret file ke sini</span>
        </button>
      )}
      <input ref={ref} type="file" accept={ALLOWED.join(',')} className="hidden" onChange={(e) => { pick(e.target.files[0]); e.target.value = ''; }} />
    </Field>
  );
}
