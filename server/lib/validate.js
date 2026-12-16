const VALID_THESIS_STATUS = ['belum_aktif', 'aktif', 'menunggu_pemeriksaan', 'revisi', 'disetujui'];
const VALID_REVISION_STATUS = ['belum_dikerjakan', 'sedang_dikerjakan', 'menunggu_pemeriksaan', 'selesai'];
const VALID_PRIORITY = ['tinggi', 'sedang', 'rendah'];
const VALID_ACCOUNT_STATUS = ['aktif', 'nonaktif'];

export function validateLoginBody(body = {}) {
  const identifier = String(body.identifier || '').trim();
  const password = String(body.password || '');
  if (!identifier || !password) return 'Email/NIM dan password wajib diisi.';
  return null;
}

export function validateSupervisionBody(body = {}) {
  const date = String(body.date || '').trim();
  const type = String(body.type || '').trim();
  const topic = String(body.topic || '').trim();
  const discussion = String(body.discussion || '').trim();
  if (!date || !type || !topic || !discussion) {
    return 'Tanggal, jenis bimbingan, topik, dan hasil diskusi wajib diisi.';
  }
  return null;
}

export function validateRevisionBody(body = {}) {
  const studentId = String(body.studentId || '').trim();
  const title = String(body.title || '').trim();
  const description = String(body.description || '').trim();
  const chapter = String(body.chapter || '').trim();
  const dueDate = String(body.dueDate || '').trim();
  const priority = String(body.priority || 'sedang').trim();
  if (!studentId || !title || !description || !chapter || !dueDate) {
    return 'Mahasiswa, judul revisi, deskripsi, bab, dan tenggat wajib diisi.';
  }
  if (!VALID_PRIORITY.includes(priority)) {
    return 'Prioritas revisi tidak valid.';
  }
  return null;
}

export function validateRevisionStatus(status, role) {
  if (!VALID_REVISION_STATUS.includes(status)) {
    return { code: 400, error: 'Status revisi tidak valid.' };
  }
  if (role === 'mahasiswa' && status === 'selesai') {
    return { code: 403, error: 'Status selesai hanya dapat ditetapkan oleh dosen pembimbing.' };
  }
  return null;
}

export function validateDocumentReview(body = {}) {
  const decision = String(body.decision || '').trim();
  const comment = String(body.comment || '').trim();
  if (!['disetujui', 'perlu_revisi'].includes(decision)) {
    return 'Keputusan pemeriksaan harus disetujui atau perlu_revisi.';
  }
  if (!comment) {
    return 'Komentar pemeriksaan wajib diisi.';
  }
  return null;
}

export function validateSupervisorsPayload(supervisors) {
  if (!Array.isArray(supervisors)) return 'Daftar pembimbing harus berupa array.';
  if (supervisors.length > 2) return 'Maksimal 2 dosen pembimbing per mahasiswa.';
  const seenLecturers = new Set();
  const seenRoles = new Set();
  for (const item of supervisors) {
    const lecturerId = String(item?.lecturerId || '').trim();
    const role = String(item?.role || '').trim();
    if (!lecturerId || !['pembimbing_1', 'pembimbing_2'].includes(role)) {
      return 'Data dosen pembimbing dan peran tidak valid.';
    }
    if (seenLecturers.has(lecturerId)) {
      return 'Dosen yang sama tidak boleh dipilih dua kali.';
    }
    if (seenRoles.has(role)) {
      return 'Peran pembimbing tidak boleh duplikat.';
    }
    seenLecturers.add(lecturerId);
    seenRoles.add(role);
  }
  return null;
}

export function validateStudentInput(body = {}, { isCreate = false } = {}) {
  const name = String(body.name || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  const nim = String(body.nim || '').trim();
  const studyProgram = String(body.studyProgram ?? body.study_program ?? '').trim();
  const thesisStatus = String(body.thesisStatus ?? body.thesis_status ?? 'aktif').trim();
  if (!name || !email || !nim || !studyProgram) {
    return 'Nama, NIM, email, dan program studi wajib diisi.';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return 'Format email tidak valid.';
  }
  if (isCreate && body.password && String(body.password).length < 6) {
    return 'Password minimal 6 karakter.';
  }
  if (!VALID_THESIS_STATUS.includes(thesisStatus)) {
    return 'Status skripsi tidak valid.';
  }
  return null;
}

export function validateLecturerInput(body = {}) {
  const name = String(body.name || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  const nidn = String(body.nidn || '').trim();
  const accountStatus = String(body.accountStatus ?? body.account_status ?? 'aktif').trim();
  if (!name || !email || !nidn) {
    return 'Nama, NIDN, dan email wajib diisi.';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return 'Format email tidak valid.';
  }
  if (!VALID_ACCOUNT_STATUS.includes(accountStatus)) {
    return 'Status akun dosen tidak valid.';
  }
  return null;
}
