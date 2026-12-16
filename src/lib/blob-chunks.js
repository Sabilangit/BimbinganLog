export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const CHUNK_RAW_BYTES = 450 * 1024; // ~600 KB base64 per dokumen Firestore (aman < 1 MiB)
const ALLOWED_EXT = ['.pdf', '.docx'];

export function validateUploadFile(file) {
  if (!file) return 'File dokumen wajib dipilih.';
  const name = String(file.name || '');
  const idx = name.lastIndexOf('.');
  const ext = idx >= 0 ? name.slice(idx).toLowerCase() : '';
  if (!ALLOWED_EXT.includes(ext)) return 'Format file harus PDF atau DOCX.';
  if (file.size > MAX_FILE_BYTES) return 'Ukuran file maksimal 10 MB.';
  return '';
}

export function bytesToBase64(uint8) {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(uint8).toString('base64');
  }
  let bin = '';
  const step = 0x8000;
  for (let i = 0; i < uint8.length; i += step) {
    bin += String.fromCharCode(...uint8.subarray(i, i + step));
  }
  return btoa(bin);
}

export function base64ToBytes(b64) {
  if (typeof Buffer !== 'undefined') {
    return new Uint8Array(Buffer.from(b64, 'base64'));
  }
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

export function splitBytesToChunks(uint8, chunkSize = CHUNK_RAW_BYTES) {
  const chunks = [];
  for (let offset = 0; offset < uint8.length; offset += chunkSize) {
    chunks.push(bytesToBase64(uint8.subarray(offset, offset + chunkSize)));
  }
  return chunks;
}

export function joinChunksToBytes(base64Chunks) {
  const parts = base64Chunks.map(base64ToBytes);
  const total = parts.reduce((sum, p) => sum + p.length, 0);
  const merged = new Uint8Array(total);
  let pos = 0;
  for (const p of parts) {
    merged.set(p, pos);
    pos += p.length;
  }
  return merged;
}

export function triggerBlobDownload(bytes, fileName, mimeType = 'application/octet-stream') {
  const blob = new Blob([bytes], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
