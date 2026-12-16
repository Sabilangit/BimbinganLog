import test from 'node:test';
import assert from 'node:assert/strict';
import { formatDate, supervisorRoleLabel, actionLabel } from '../../src/lib/format.js';
import {
  validateLogin,
  validateSupervision,
  validateRevision,
  validateDocumentReview,
  validateStudentForm,
  validateLecturerForm,
} from '../../src/lib/validation.js';
import {
  joinChunksToBytes,
  MAX_FILE_BYTES,
  splitBytesToChunks,
  validateUploadFile,
} from '../../src/lib/blob-chunks.js';

test('format helpers bekerja sesuai spesifikasi Indonesia', () => {
  assert.equal(formatDate('2026-12-14'), '14 Des 2026');
  assert.equal(formatDate(null), '-');
  assert.equal(supervisorRoleLabel('pembimbing_1'), 'Pembimbing 1');
  assert.equal(supervisorRoleLabel('pembimbing_2'), 'Pembimbing 2');
  assert.equal(actionLabel('setujui_dokumen'), 'Persetujuan Dokumen');
});

test('validation helpers menolak input wajib yang kosong dan format salah', () => {
  assert.equal(Object.keys(validateLogin({ identifier: '', password: '' })).length, 2);
  assert.equal(Object.keys(validateLogin({ identifier: '2201010101', password: 'abc' })).length, 0);

  assert.equal(Object.keys(validateSupervision({})).length, 4);
  assert.equal(Object.keys(validateRevision({})).length, 5);
  assert.equal(Object.keys(validateDocumentReview({ comment: ' ' })).length, 1);

  const stErr = validateStudentForm({ name: 'Budi', nim: '123', email: 'salah', studyProgram: 'TI' });
  assert.ok(stErr.email);
  const lecErr = validateLecturerForm({ name: 'Dr. X', nidn: '041', email: 'x@kampus.ac.id' });
  assert.equal(Object.keys(lecErr).length, 0);
});

test('blob-chunks memvalidasi PDF/DOCX <= 10 MB serta split/join biner dengan utuh', () => {
  assert.ok(validateUploadFile({ name: 'catatan.txt', size: 100 }).includes('PDF atau DOCX'));
  assert.ok(validateUploadFile({ name: 'skripsi.pdf', size: MAX_FILE_BYTES + 1 }).includes('10 MB'));
  assert.equal(validateUploadFile({ name: 'skripsi.docx', size: 2048 }), '');

  const sample = new TextEncoder().encode('%PDF-1.4\nBimbinganLog Binary Payload 0123456789');
  const chunks = splitBytesToChunks(sample, 10);
  assert.ok(chunks.length >= 4);
  const restored = joinChunksToBytes(chunks);
  assert.deepEqual(restored, sample);
});
