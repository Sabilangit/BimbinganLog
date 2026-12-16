export function validateLogin({ identifier = '', password = '' }) {
  const e = {};
  if (!String(identifier).trim()) e.identifier = 'Email atau NIM wajib diisi.';
  if (!String(password)) e.password = 'Password wajib diisi.';
  return e;
}

export function validateSupervision({ date = '', type = '', topic = '', discussion = '' }) {
  const e = {};
  if (!String(date).trim()) e.date = 'Tanggal bimbingan wajib diisi.';
  if (!String(type).trim()) e.type = 'Jenis bimbingan wajib dipilih.';
  if (!String(topic).trim()) e.topic = 'Topik pembahasan wajib diisi.';
  if (!String(discussion).trim()) e.discussion = 'Hasil diskusi wajib diisi.';
  return e;
}

export function validateRevision({ studentId = '', title = '', chapter = '', dueDate = '', description = '' }) {
  const e = {};
  if (!String(studentId).trim()) e.studentId = 'Mahasiswa wajib dipilih.';
  if (!String(title).trim()) e.title = 'Judul revisi wajib diisi.';
  if (!String(chapter).trim()) e.chapter = 'Bab terkait wajib dipilih.';
  if (!String(dueDate).trim()) e.dueDate = 'Tenggat pengerjaan wajib diisi.';
  if (!String(description).trim()) e.description = 'Deskripsi revisi wajib diisi.';
  return e;
}

export function validateDocumentReview({ comment = '' }) {
  const e = {};
  if (!String(comment).trim()) e.comment = 'Komentar pemeriksaan wajib diisi.';
  return e;
}

export function validateStudentForm({ name = '', nim = '', email = '', studyProgram = '' }) {
  const e = {};
  if (!String(name).trim()) e.name = 'Nama lengkap wajib diisi.';
  if (!String(nim).trim()) e.nim = 'NIM wajib diisi.';
  if (!String(email).trim()) e.email = 'Email wajib diisi.';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())) e.email = 'Format email tidak valid.';
  if (!String(studyProgram).trim()) e.studyProgram = 'Program studi wajib diisi.';
  return e;
}

export function validateLecturerForm({ name = '', nidn = '', email = '' }) {
  const e = {};
  if (!String(name).trim()) e.name = 'Nama lengkap wajib diisi.';
  if (!String(nidn).trim()) e.nidn = 'NIDN wajib diisi.';
  if (!String(email).trim()) e.email = 'Email wajib diisi.';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())) e.email = 'Format email tidak valid.';
  return e;
}

export function validateProfileForm({ name = '', email = '' }) {
  const e = {};
  if (!String(name).trim()) e.name = 'Nama lengkap wajib diisi.';
  if (!String(email).trim()) e.email = 'Email wajib diisi.';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())) e.email = 'Format email tidak valid.';
  return e;
}
