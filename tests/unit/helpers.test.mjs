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
