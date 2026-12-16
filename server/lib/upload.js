import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { newId } from './crypto.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const UPLOAD_DIR = path.resolve(__dirname, '../uploads');
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
const ALLOWED_EXT = new Set(['.pdf', '.docx']);

/** Baca raw request body dengan batas ukuran agar upload > 10 MB langsung ditolak sebelum parsing penuh. */
function readRawBody(req, maxBytes) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    let aborted = false;
    req.on('data', (chunk) => {
      if (aborted) return;
      total += chunk.length;
      if (total > maxBytes) {
        aborted = true;
        reject(Object.assign(new Error('Ukuran file maksimal 10 MB.'), { status: 400 }));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!aborted) resolve(Buffer.concat(chunks));
    });
    req.on('error', (err) => {
      if (!aborted) reject(err);
    });
  });
}

/**
 * Parse multipart/form-data memakai Web FormData bawaan Node 26.
 * Mengembalikan { fields, file } di mana file boleh opsional bila required=false.
 */
export async function parseMultipartUpload(req, { fieldName = 'file', required = true } = {}) {
  const ct = req.headers['content-type'] || '';
  if (!ct.includes('multipart/form-data')) {
    throw Object.assign(new Error('Permintaan harus berupa multipart/form-data.'), { status: 400 });
  }
  const contentLength = Number(req.headers['content-length'] || 0);
  if (contentLength > MAX_FILE_BYTES + 1024 * 1024) {
    throw Object.assign(new Error('Ukuran file maksimal 10 MB.'), { status: 400 });
  }

  const raw = await readRawBody(req, MAX_FILE_BYTES + 1024 * 1024);
  const form = await new Response(raw, { headers: { 'content-type': ct } }).formData();

  const fields = {};
  let uploadedFile = null;
  for (const [k, v] of form.entries()) {
    if (v instanceof File) {
      if (k === fieldName && v.size > 0) uploadedFile = v;
    } else {
      fields[k] = String(v);
    }
  }

  if (!uploadedFile) {
    if (required) throw Object.assign(new Error('File dokumen wajib dipilih.'), { status: 400 });
    return { fields, file: null };
  }

  const originalName = path.basename(uploadedFile.name || 'dokumen');
  const ext = path.extname(originalName).toLowerCase();
  if (!ALLOWED_EXT.has(ext)) {
    throw Object.assign(new Error('Format file harus PDF atau DOCX.'), { status: 400 });
  }
  if (uploadedFile.size > MAX_FILE_BYTES) {
    throw Object.assign(new Error('Ukuran file maksimal 10 MB.'), { status: 400 });
  }

  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const safeBase = originalName.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storedName = `${newId()}-${safeBase}`;
  const bytes = Buffer.from(await uploadedFile.arrayBuffer());
  fs.writeFileSync(path.join(UPLOAD_DIR, storedName), bytes);

  return {
    fields,
    file: {
      originalName,
      storedName,
      size: uploadedFile.size,
      ext,
    },
  };
}
