import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { getFirebase, withSecondaryAuth } from './firebase.js';
import {
  joinChunksToBytes,
  splitBytesToChunks,
  triggerBlobDownload,
  validateUploadFile,
} from './blob-chunks.js';

const newId = () => crypto.randomUUID();
const nowIso = () => new Date().toISOString();

const STATUS_LABEL = {
  belum_dikerjakan: 'Belum Dikerjakan',
  sedang_dikerjakan: 'Sedang Dikerjakan',
  menunggu_pemeriksaan: 'Menunggu Pemeriksaan',
  selesai: 'Selesai',
};

function makeError(message, status = 400) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function waitForAuthUser(auth) {
  if (auth.currentUser) return Promise.resolve(auth.currentUser);
  return new Promise((resolve) => {
    const unsub = onAuthStateChanged(auth, (u) => {
      unsub();
      resolve(u || null);
    });
  });
}

async function getCtx() {
  const { auth, db } = getFirebase();
  const fbUser = await waitForAuthUser(auth);
  if (!fbUser) throw makeError('Silakan masuk terlebih dahulu.', 401);
  const userSnap = await getDoc(doc(db, 'users', fbUser.uid));
  if (!userSnap.exists()) throw makeError('Profil pengguna tidak ditemukan.', 401);
  const user = { id: fbUser.uid, ...userSnap.data() };

  let student = null;
  let lecturer = null;
  if (user.role === 'mahasiswa' && user.student_id) {
    const sSnap = await getDoc(doc(db, 'students', user.student_id));
    if (sSnap.exists()) student = { id: sSnap.id, ...sSnap.data() };
  }
  if (user.role === 'dosen' && user.lecturer_id) {
    const lSnap = await getDoc(doc(db, 'lecturers', user.lecturer_id));
    if (lSnap.exists()) lecturer = { id: lSnap.id, ...lSnap.data() };
    if (lecturer?.account_status === 'nonaktif') {
      await signOut(auth);
      throw makeError('Akun Anda dinonaktifkan. Hubungi Admin Prodi.', 403);
    }
  }
  return { auth, db, user, student, lecturer };
}

async function allMap(db, colName, constraints = []) {
  const q = constraints.length ? query(collection(db, colName), ...constraints) : collection(db, colName);
  const snap = await getDocs(q);
  const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  return { list, map: new Map(list.map((item) => [item.id, item])) };
}

/**
 * Ambil data students & student_supervisors sesuai cakupan peran agar tidak men-scan koleksi terlarang.
 */
async function fetchScopedContext(db, user, student, lecturer) {
  if (user.role === 'admin') {
    const [{ list: students, map: studentMap }, { list: links }] = await Promise.all([
      allMap(db, 'students'),
      allMap(db, 'student_supervisors'),
    ]);
    return { students, studentMap, studentIds: students.map((s) => s.id), links };
  }

  if (user.role === 'mahasiswa') {
    if (!student) return { students: [], studentMap: new Map(), studentIds: [], links: [] };
    const { list: links } = await allMap(db, 'student_supervisors', [where('student_id', '==', student.id)]);
    return {
      students: [student],
      studentMap: new Map([[student.id, student]]),
      studentIds: [student.id],
      links,
    };
  }

  if (user.role === 'dosen' && lecturer) {
    const { list: myLinks } = await allMap(db, 'student_supervisors', [where('lecturer_id', '==', lecturer.id)]);
    const studentIds = [...new Set(myLinks.map((l) => l.student_id))];
    const [stSnaps, linkGroups] = await Promise.all([
      Promise.all(studentIds.map((sid) => getDoc(doc(db, 'students', sid)))),
      Promise.all(studentIds.map((sid) => allMap(db, 'student_supervisors', [where('student_id', '==', sid)]))),
    ]);
    const students = stSnaps.filter((s) => s.exists()).map((s) => ({ id: s.id, ...s.data() }));
    const studentMap = new Map(students.map((s) => [s.id, s]));
    const links = linkGroups.flatMap((g) => g.list);
    return { students, studentMap, studentIds, links };
  }

  return { students: [], studentMap: new Map(), studentIds: [], links: [] };
}

/**
 * Ambil dokumen koleksi (supervisions, revisions, documents) sesuai cakupan studentIds untuk mahasiswa/dosen.
 */
async function fetchByStudentScope(db, colName, role, studentIds) {
  if (role === 'admin') return allMap(db, colName);
  if (!studentIds.length) return { list: [], map: new Map() };
  const groups = await Promise.all(
    studentIds.map((sid) => allMap(db, colName, [where('student_id', '==', sid)])),
  );
  const list = groups.flatMap((g) => g.list);
  return { list, map: new Map(list.map((item) => [item.id, item])) };
}

async function logActivity(db, userId, action, detail) {
  await setDoc(doc(db, 'activity_logs', newId()), {
    user_id: userId,
    action,
    detail,
    created_at: nowIso(),
  });
}

async function createNotification(db, userId, message) {
  await setDoc(doc(db, 'notifications', newId()), {
    user_id: userId,
    message,
    is_read: false,
    created_at: nowIso(),
  });
}

async function getStudentSupervisors(db, studentId) {
  const { list: links } = await allMap(db, 'student_supervisors', [where('student_id', '==', studentId)]);
  const { map: lecMap } = await allMap(db, 'lecturers');
  const { map: userMap } = await allMap(db, 'users');
  return links
    .map((l) => {
      const lec = lecMap.get(l.lecturer_id);
      const u = lec ? userMap.get(lec.user_id) : null;
      return {
        lecturer_id: l.lecturer_id,
        user_id: lec?.user_id || '',
        name: u?.name || '-',
        email: u?.email || '',
        nidn: lec?.nidn || '',
        role: l.role,
      };
    })
    .sort((a, b) => a.role.localeCompare(b.role));
}

async function saveFileChunks(db, parentCollection, parentId, file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const chunks = splitBytesToChunks(bytes);
  for (let i = 0; i < chunks.length; i += 1) {
    await setDoc(doc(db, parentCollection, parentId, 'chunks', String(i)), {
      index: i,
      data: chunks[i],
    });
  }
  return chunks.length;
}

async function downloadChunks(db, parentCollection, parentId, fileName, fallbackText) {
  const snap = await getDocs(collection(db, parentCollection, parentId, 'chunks'));
  if (!snap.empty) {
    const ordered = snap.docs
      .map((d) => d.data())
      .sort((a, b) => Number(a.index) - Number(b.index))
      .map((c) => c.data);
    const bytes = joinChunksToBytes(ordered);
    const mime = fileName.toLowerCase().endsWith('.pdf')
      ? 'application/pdf'
      : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    triggerBlobDownload(bytes, fileName, mime);
    return;
  }
  triggerBlobDownload(new TextEncoder().encode(fallbackText), fileName, 'application/octet-stream');
}

async function buildMePayload({ db, user, student, lecturer }) {
  const base = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    photo_url: user.photo_url || null,
  };
  if (user.role === 'mahasiswa' && student) {
    const supervisors = await getStudentSupervisors(db, student.id);
    return {
      ...base,
      studentId: student.id,
      nim: student.nim,
      study_program: student.study_program,
      thesis_title: student.thesis_title || null,
      progress: Number(student.progress || 0),
      thesis_status: student.thesis_status || 'aktif',
      supervisors,
    };
  }
  if (user.role === 'dosen' && lecturer) {
    const { list: links } = await allMap(db, 'student_supervisors', [where('lecturer_id', '==', lecturer.id)]);
    return {
      ...base,
      lecturerId: lecturer.id,
      nidn: lecturer.nidn,
      account_status: lecturer.account_status,
      student_count: links.length,
    };
  }
  return base;
}

export const authApi = {
  async login({ identifier, password, remember = false }) {
    const { auth, db } = getFirebase();
    const raw = String(identifier || '').trim();
    if (!raw || !password) throw makeError('Email/NIM dan password wajib diisi.', 400);

    let email = raw.toLowerCase();
    if (!email.includes('@')) {
      const lookupSnap = await getDoc(doc(db, 'login_lookup', raw));
      if (!lookupSnap.exists()) throw makeError('Email/NIM atau password salah.', 401);
      email = String(lookupSnap.data().email || '').toLowerCase();
    }

    await setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence);

    let cred;
    try {
      cred = await signInWithEmailAndPassword(auth, email, String(password));
    } catch {
      throw makeError('Email/NIM atau password salah.', 401);
    }

    const userSnap = await getDoc(doc(db, 'users', cred.user.uid));
    if (!userSnap.exists()) {
      await signOut(auth);
      throw makeError('Email/NIM atau password salah.', 401);
    }
    const user = userSnap.data();

    if (user.role === 'dosen' && user.lecturer_id) {
      const lecSnap = await getDoc(doc(db, 'lecturers', user.lecturer_id));
      if (lecSnap.exists() && lecSnap.data().account_status === 'nonaktif') {
        await signOut(auth);
        throw makeError('Akun Anda dinonaktifkan. Hubungi Admin Prodi.', 403);
      }
    }

    await logActivity(db, cred.user.uid, 'login', `${user.name} masuk ke sistem`);
    return { id: cred.user.uid, name: user.name, role: user.role };
  },

  async logout() {
    const { auth } = getFirebase();
    await signOut(auth);
    return { ok: true };
  },

  async me() {
    const ctx = await getCtx();
    return buildMePayload(ctx);
  },

  async updateProfile(payload = {}) {
    const { db, user, student } = await getCtx();
    const name = String(payload.name || '').trim();
    const email = String(payload.email || '').trim().toLowerCase();
    if (!name || !email) throw makeError('Nama dan email wajib diisi.', 400);

    await updateDoc(doc(db, 'users', user.id), { name, email });
    if (user.role === 'mahasiswa' && student && 'thesisTitle' in payload) {
      const thesis_title = String(payload.thesisTitle || '').trim() || null;
      await updateDoc(doc(db, 'students', student.id), { thesis_title });
    }
    return this.me();
  },
};

export const supervisionsApi = {
  async list(params = {}) {
    const { db, user, student, lecturer } = await getCtx();
    const [{ studentMap, studentIds }, { map: lecMap }, { map: userMap }] = await Promise.all([
      fetchScopedContext(db, user, student, lecturer),
      allMap(db, 'lecturers'),
      allMap(db, 'users'),
    ]);
    const { list: svs } = await fetchByStudentScope(db, 'supervisions', user.role, studentIds);

    const q = String(params.q || '').trim().toLowerCase();
    return svs
      .filter((sv) => {
        if (params.studentId && sv.student_id !== params.studentId) return false;
        if (params.status && sv.status !== params.status) return false;
        return true;
      })
      .map((sv) => {
        const st = studentMap.get(sv.student_id);
        const su = st ? userMap.get(st.user_id) : null;
        const lec = lecMap.get(sv.lecturer_id);
        const lu = lec ? userMap.get(lec.user_id) : null;
        return {
          ...sv,
          student_name: su?.name || '-',
          student_nim: st?.nim || '-',
          lecturer: lu?.name || '-',
        };
      })
      .filter((sv) => !q || `${sv.topic} ${sv.type} ${sv.student_name} ${sv.lecturer}`.toLowerCase().includes(q))
      .sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.created_at).localeCompare(String(a.created_at)));
  },

  async get(id) {
    const { db, user, student, lecturer } = await getCtx();
    const svSnap = await getDoc(doc(db, 'supervisions', id));
    if (!svSnap.exists()) throw makeError('Catatan bimbingan tidak ditemukan.', 404);
    const sv = { id: svSnap.id, ...svSnap.data() };

    if (user.role === 'mahasiswa' && sv.student_id !== student?.id) {
      throw makeError('Catatan bimbingan tidak ditemukan.', 404);
    }
    if (user.role === 'dosen') {
      const link = await getDoc(doc(db, 'student_supervisors', `${sv.student_id}_${lecturer?.id}`));
      if (!link.exists()) throw makeError('Catatan bimbingan tidak ditemukan.', 404);
    }

    const [stSnap, lecSnap, { list: comments }, { list: revs }, { map: userMap }, { map: lecMap }] = await Promise.all([
      getDoc(doc(db, 'students', sv.student_id)),
      getDoc(doc(db, 'lecturers', sv.lecturer_id)),
      allMap(db, 'comments', [where('supervision_id', '==', sv.id)]),
      allMap(db, 'revisions', [where('student_id', '==', sv.student_id)]),
      allMap(db, 'users'),
      allMap(db, 'lecturers'),
    ]);

    const st = stSnap.exists() ? stSnap.data() : {};
    const su = st.user_id ? userMap.get(st.user_id) : null;
    const lu = lecSnap.exists() ? userMap.get(lecSnap.data().user_id) : null;

    return {
      ...sv,
      student_name: su?.name || '-',
      student_nim: st.nim || '-',
      study_program: st.study_program || '',
      lecturer: lu?.name || '-',
      comments: comments
        .map((c) => {
          const au = userMap.get(c.author_id);
          return { ...c, author_name: au?.name || '-', author_role: au?.role || 'dosen' };
        })
        .sort((a, b) => String(a.created_at).localeCompare(String(b.created_at))),
      revisions: revs
        .filter((r) => r.supervision_id === sv.id || r.given_at === sv.date)
        .map((r) => {
          const rLec = lecMap.get(r.lecturer_id);
          const rLu = rLec ? userMap.get(rLec.user_id) : null;
          return { ...r, lecturer_name: rLu?.name || '-' };
        }),
    };
  },

  async create(payload, isFormData = false) {
    const { db, user, student } = await getCtx();
    if (user.role !== 'mahasiswa' || !student) throw makeError('Hanya mahasiswa yang dapat menambah catatan.', 403);

    let data = payload || {};
    let attachmentFile = null;
    if (isFormData && payload instanceof FormData) {
      data = {};
      for (const [k, v] of payload.entries()) {
        if (v instanceof File && v.size > 0) attachmentFile = v;
        else data[k] = String(v);
      }
    }

    if (attachmentFile) {
      const fErr = validateUploadFile(attachmentFile);
      if (fErr) throw makeError(fErr, 400);
    }

    const supervisors = await getStudentSupervisors(db, student.id);
    if (!supervisors.length) throw makeError('Anda belum memiliki dosen pembimbing.', 400);

    const lecturerId = data.lecturerId && supervisors.some((s) => s.lecturer_id === data.lecturerId)
      ? data.lecturerId
      : supervisors[0].lecturer_id;

    const id = newId();
    const record = {
      student_id: student.id,
      lecturer_id: lecturerId,
      date: String(data.date || '').trim(),
      type: String(data.type || '').trim(),
      topic: String(data.topic || '').trim(),
      discussion: String(data.discussion || '').trim(),
      lecturer_notes: data.lecturerNotes ? String(data.lecturerNotes).trim() : null,
      status: 'menunggu',
      attachment_url: attachmentFile ? `firestore://${id}/${attachmentFile.name}` : null,
      attachment_name: attachmentFile ? attachmentFile.name : null,
      created_at: nowIso(),
    };

    await setDoc(doc(db, 'supervisions', id), record);
    if (attachmentFile) await saveFileChunks(db, 'supervisions', id, attachmentFile);

    if (student.thesis_status === 'belum_aktif') {
      await updateDoc(doc(db, 'students', student.id), { thesis_status: 'aktif' });
    }

    for (const sup of supervisors) {
      await createNotification(db, sup.user_id, `${user.name} menambahkan catatan bimbingan "${record.topic}"`);
    }
    await logActivity(db, user.id, 'catatan_baru', `${user.name} menambahkan catatan bimbingan "${record.topic}"`);

    return { id, status: 'menunggu', attachment_url: record.attachment_url };
  },

  async addComment(id, payload = {}) {
    const { db, user, lecturer } = await getCtx();
    if (user.role !== 'dosen' || !lecturer) throw makeError('Akses ditolak.', 403);

    const svSnap = await getDoc(doc(db, 'supervisions', id));
    if (!svSnap.exists()) throw makeError('Catatan bimbingan tidak ditemukan.', 404);
    const sv = svSnap.data();

    const link = await getDoc(doc(db, 'student_supervisors', `${sv.student_id}_${lecturer.id}`));
    if (!link.exists()) throw makeError('Anda bukan pembimbing mahasiswa ini.', 403);

    const bodyText = String(payload.body || '').trim();
    if (!bodyText) throw makeError('Komentar atau arahan wajib diisi.', 400);

    const nextStatus = ['menunggu', 'ditinjau', 'selesai'].includes(payload.status) ? payload.status : 'ditinjau';
    const commentId = newId();
    await setDoc(doc(db, 'comments', commentId), {
      author_id: user.id,
      supervision_id: id,
      document_id: null,
      body: bodyText,
      created_at: nowIso(),
    });
    await updateDoc(doc(db, 'supervisions', id), { lecturer_notes: bodyText, status: nextStatus });

    const stSnap = await getDoc(doc(db, 'students', sv.student_id));
    if (stSnap.exists()) {
      await createNotification(db, stSnap.data().user_id, `${user.name} memberi arahan pada bimbingan "${sv.topic}"`);
    }
    return { id: commentId, body: bodyText, status: nextStatus };
  },

  async downloadAttachment(sv) {
    const { db } = await getCtx();
    const name = sv.attachment_name || 'lampiran-bimbingan.pdf';
    await downloadChunks(db, 'supervisions', sv.id, name, `Lampiran Bimbingan: ${sv.topic}`);
  },
};

export const revisionsApi = {
  async list(params = {}) {
    const { db, user, student, lecturer } = await getCtx();
    const [{ studentMap, studentIds }, { map: lecMap }, { map: userMap }] = await Promise.all([
      fetchScopedContext(db, user, student, lecturer),
      allMap(db, 'lecturers'),
      allMap(db, 'users'),
    ]);
    const { list: revs } = await fetchByStudentScope(db, 'revisions', user.role, studentIds);

    const q = String(params.q || '').trim().toLowerCase();
    return revs
      .filter((r) => {
        if (params.studentId && r.student_id !== params.studentId) return false;
        if (params.status && r.status !== params.status) return false;
        return true;
      })
      .map((r) => {
        const st = studentMap.get(r.student_id);
        const su = st ? userMap.get(st.user_id) : null;
        const lec = lecMap.get(r.lecturer_id);
        const lu = lec ? userMap.get(lec.user_id) : null;
        return {
          ...r,
          student_name: su?.name || '-',
          student_nim: st?.nim || '-',
          lecturer_name: lu?.name || '-',
        };
      })
      .filter((r) => !q || `${r.title} ${r.chapter} ${r.student_name}`.toLowerCase().includes(q))
      .sort((a, b) => String(a.due_date).localeCompare(String(b.due_date)));
  },

  async create(payload = {}) {
    const { db, user, lecturer } = await getCtx();
    if (user.role !== 'dosen' || !lecturer) throw makeError('Hanya dosen yang dapat menambah revisi.', 403);

    const { studentId, supervisionId = null, title, description, chapter, dueDate, priority = 'sedang' } = payload;
    const link = await getDoc(doc(db, 'student_supervisors', `${studentId}_${lecturer.id}`));
    if (!link.exists()) throw makeError('Anda bukan dosen pembimbing mahasiswa tersebut.', 403);

    const stSnap = await getDoc(doc(db, 'students', studentId));
    if (!stSnap.exists()) throw makeError('Mahasiswa tidak ditemukan.', 404);
    const stUser = await getDoc(doc(db, 'users', stSnap.data().user_id));

    const id = newId();
    await setDoc(doc(db, 'revisions', id), {
      student_id: studentId,
      lecturer_id: lecturer.id,
      supervision_id: supervisionId,
      title: String(title).trim(),
      description: String(description).trim(),
      chapter: String(chapter).trim(),
      given_at: nowIso().slice(0, 10),
      due_date: String(dueDate).trim(),
      status: 'belum_dikerjakan',
      priority,
    });

    await createNotification(db, stSnap.data().user_id, `${user.name} menambahkan revisi: ${String(title).trim()}`);
    await logActivity(db, user.id, 'tambah_revisi', `${user.name} menambah revisi "${String(title).trim()}" untuk ${stUser.data()?.name || '-'}`);
    return { id, status: 'belum_dikerjakan' };
  },

  async updateStatus(id, status) {
    const { db, user, student, lecturer } = await getCtx();
    const revSnap = await getDoc(doc(db, 'revisions', id));
    if (!revSnap.exists()) throw makeError('Revisi tidak ditemukan.', 404);
    const rev = revSnap.data();

    if (user.role === 'mahasiswa') {
      if (rev.student_id !== student?.id) throw makeError('Anda tidak berhak mengubah revisi mahasiswa lain.', 403);
      if (status === 'selesai') throw makeError('Status selesai hanya dapat ditetapkan oleh dosen pembimbing.', 403);
    } else if (user.role === 'dosen') {
      const link = await getDoc(doc(db, 'student_supervisors', `${rev.student_id}_${lecturer?.id}`));
      if (!link.exists()) throw makeError('Anda bukan pembimbing mahasiswa tersebut.', 403);
    }

    await updateDoc(doc(db, 'revisions', id), { status });

    const stSnap = await getDoc(doc(db, 'students', rev.student_id));
    if (status === 'selesai' && rev.status !== 'selesai' && stSnap.exists()) {
      const nextProgress = Math.min(100, Number(stSnap.data().progress || 0) + 5);
      await updateDoc(doc(db, 'students', rev.student_id), { progress: nextProgress });
    }

    await logActivity(db, user.id, 'ubah_status_revisi', `${user.name} mengubah status "${rev.title}" menjadi ${STATUS_LABEL[status]}`);
    if (user.role === 'mahasiswa' && status === 'menunggu_pemeriksaan') {
      const sups = await getStudentSupervisors(db, rev.student_id);
      for (const s of sups) {
        await createNotification(db, s.user_id, `${user.name} menandai revisi "${rev.title}" siap diperiksa`);
      }
    } else if (user.role === 'dosen' && stSnap.exists()) {
      await createNotification(db, stSnap.data().user_id, `${user.name} mengubah status revisi "${rev.title}" menjadi ${STATUS_LABEL[status]}`);
    }
    return { id, status };
  },
};

export const documentsApi = {
  async list(params = {}) {
    const { db, user, student, lecturer } = await getCtx();
    const [{ studentMap, studentIds, links }, { map: userMap }, { list: allComments }] = await Promise.all([
      fetchScopedContext(db, user, student, lecturer),
      allMap(db, 'users'),
      allMap(db, 'comments'),
    ]);
    const { list: docs } = await fetchByStudentScope(db, 'documents', user.role, studentIds);

    const supRoleByStudent = new Map();
    if (user.role === 'dosen' && lecturer) {
      for (const l of links) {
        if (l.lecturer_id === lecturer.id) supRoleByStudent.set(l.student_id, l.role);
      }
    }

    const commentsByDoc = new Map();
    for (const c of allComments) {
      if (!c.document_id) continue;
      const au = userMap.get(c.author_id);
      const entry = { ...c, author_name: au?.name || '-', author_role: au?.role || 'dosen' };
      if (!commentsByDoc.has(c.document_id)) commentsByDoc.set(c.document_id, []);
      commentsByDoc.get(c.document_id).push(entry);
    }

    const q = String(params.q || '').trim().toLowerCase();
    return docs
      .filter((d) => {
        if (params.studentId && d.student_id !== params.studentId) return false;
        if (params.status && d.review_status !== params.status) return false;
        return true;
      })
      .map((d) => {
        const st = studentMap.get(d.student_id);
        const su = st ? userMap.get(st.user_id) : null;
        return {
          ...d,
          student_name: su?.name || '-',
          student_nim: st?.nim || '-',
          thesis_title: st?.thesis_title || '',
          my_supervisor_role: supRoleByStudent.get(d.student_id) || null,
          comments: (commentsByDoc.get(d.id) || []).sort((a, b) => String(a.created_at).localeCompare(String(b.created_at))),
        };
      })
      .filter((d) => !q || `${d.file_name} ${d.student_name}`.toLowerCase().includes(q))
      .sort((a, b) => String(b.uploaded_at).localeCompare(String(a.uploaded_at)) || Number(b.version) - Number(a.version));
  },

  async get(id) {
    const { db, user, student, lecturer } = await getCtx();
    const docSnap = await getDoc(doc(db, 'documents', id));
    if (!docSnap.exists()) throw makeError('Dokumen tidak ditemukan.', 404);
    const d = { id: docSnap.id, ...docSnap.data() };

    let myRole = null;
    if (user.role === 'mahasiswa' && d.student_id !== student?.id) throw makeError('Dokumen tidak ditemukan.', 404);
    if (user.role === 'dosen') {
      const link = await getDoc(doc(db, 'student_supervisors', `${d.student_id}_${lecturer?.id}`));
      if (!link.exists()) throw makeError('Dokumen tidak ditemukan.', 404);
      myRole = link.data().role;
    }

    const [stSnap, { list: comments }, { map: userMap }, supervisors] = await Promise.all([
      getDoc(doc(db, 'students', d.student_id)),
      allMap(db, 'comments', [where('document_id', '==', id)]),
      allMap(db, 'users'),
      getStudentSupervisors(db, d.student_id),
    ]);

    const st = stSnap.exists() ? stSnap.data() : {};
    const su = st.user_id ? userMap.get(st.user_id) : null;

    return {
      ...d,
      student_name: su?.name || '-',
      student_nim: st.nim || '-',
      study_program: st.study_program || '',
      thesis_title: st.thesis_title || '',
      my_supervisor_role: myRole,
      supervisors,
      comments: comments
        .map((c) => {
          const au = userMap.get(c.author_id);
          return { ...c, author_name: au?.name || '-', author_role: au?.role || 'dosen' };
        })
        .sort((a, b) => String(a.created_at).localeCompare(String(b.created_at))),
    };
  },

  async upload(file) {
    const { db, user, student } = await getCtx();
    if (user.role !== 'mahasiswa' || !student) throw makeError('Hanya mahasiswa yang dapat mengunggah dokumen.', 403);

    const err = validateUploadFile(file);
    if (err) throw makeError(err, 400);

    const { list: existing } = await allMap(db, 'documents', [where('student_id', '==', student.id)]);
    const nextVersion = existing.reduce((m, x) => Math.max(m, Number(x.version || 0)), 0) + 1;

    const id = newId();
    const record = {
      student_id: student.id,
      file_name: file.name,
      file_url: `firestore://${id}/${file.name}`,
      version: nextVersion,
      uploaded_at: nowIso(),
      review_status: 'menunggu',
      lecturer_note: null,
    };

    await setDoc(doc(db, 'documents', id), record);
    await saveFileChunks(db, 'documents', id, file);
    await updateDoc(doc(db, 'students', student.id), { thesis_status: 'menunggu_pemeriksaan' });

    const sups = await getStudentSupervisors(db, student.id);
    for (const s of sups) {
      await createNotification(db, s.user_id, `${user.name} mengunggah dokumen versi ${nextVersion}`);
    }
    await logActivity(db, user.id, 'upload_dokumen', `${user.name} mengunggah ${file.name}`);

    return { id, ...record, reviewStatus: 'menunggu' };
  },

  async addComment(id, comment) {
    const { db, user, lecturer } = await getCtx();
    if (user.role !== 'dosen' || !lecturer) throw makeError('Akses ditolak.', 403);

    const docSnap = await getDoc(doc(db, 'documents', id));
    if (!docSnap.exists()) throw makeError('Dokumen tidak ditemukan.', 404);
    const d = docSnap.data();

    const link = await getDoc(doc(db, 'student_supervisors', `${d.student_id}_${lecturer.id}`));
    if (!link.exists()) throw makeError('Anda bukan dosen pembimbing mahasiswa ini.', 403);

    const body = String(comment || '').trim();
    if (!body) throw makeError('Komentar wajib diisi.', 400);

    const commentId = newId();
    await setDoc(doc(db, 'comments', commentId), {
      author_id: user.id,
      supervision_id: null,
      document_id: id,
      body,
      created_at: nowIso(),
    });

    const stSnap = await getDoc(doc(db, 'students', d.student_id));
    if (stSnap.exists()) {
      await createNotification(db, stSnap.data().user_id, `${user.name} memberi komentar pada dokumen ${d.file_name}`);
    }
    return { id: commentId, body, author_name: user.name };
  },

  async review(id, { decision, comment }) {
    const { db, user, lecturer } = await getCtx();
    if (user.role !== 'dosen' || !lecturer) throw makeError('Akses ditolak.', 403);

    const docSnap = await getDoc(doc(db, 'documents', id));
    if (!docSnap.exists()) throw makeError('Dokumen tidak ditemukan.', 404);
    const d = docSnap.data();

    const link = await getDoc(doc(db, 'student_supervisors', `${d.student_id}_${lecturer.id}`));
    if (!link.exists()) throw makeError('Anda bukan dosen pembimbing mahasiswa ini.', 403);
    if (link.data().role !== 'pembimbing_1') {
      throw makeError('Status final dokumen hanya dapat ditentukan oleh Pembimbing 1. Pembimbing 2 dapat memberikan komentar.', 403);
    }

    const note = String(comment || '').trim();
    if (!note) throw makeError('Komentar pemeriksaan wajib diisi.', 400);

    await updateDoc(doc(db, 'documents', id), { review_status: decision, lecturer_note: note });
    await setDoc(doc(db, 'comments', newId()), {
      author_id: user.id,
      supervision_id: null,
      document_id: id,
      body: note,
      created_at: nowIso(),
    });

    const stSnap = await getDoc(doc(db, 'students', d.student_id));
    if (stSnap.exists()) {
      const st = stSnap.data();
      const nextThesisStatus = decision === 'disetujui' ? 'disetujui' : 'revisi';
      const nextProgress = decision === 'disetujui' ? Math.min(100, Number(st.progress || 0) + 10) : Number(st.progress || 0);
      await updateDoc(doc(db, 'students', d.student_id), { thesis_status: nextThesisStatus, progress: nextProgress });

      const su = await getDoc(doc(db, 'users', st.user_id));
      const msg = decision === 'disetujui' ? 'telah disetujui' : 'memerlukan revisi';
      await createNotification(db, st.user_id, `Dokumen versi ${d.version} ${msg} oleh ${user.name}`);
      await logActivity(
        db,
        user.id,
        decision === 'disetujui' ? 'setujui_dokumen' : 'tambah_revisi',
        `${user.name} ${decision === 'disetujui' ? 'menyetujui' : 'meminta revisi'} dokumen ${su.data()?.name || '-'} (v${d.version})`,
      );
    }
    return { id, review_status: decision, lecturer_note: note };
  },

  async download(item) {
    const { db } = await getCtx();
    const fallback = `BimbinganLog - Pratinjau Dokumen Skripsi\nNama File: ${item.file_name}\nVersi: v${item.version}\nStatus: ${item.review_status}\nCatatan: ${item.lecturer_note || '-'}\n`;
    await downloadChunks(db, 'documents', item.id, item.file_name, fallback);
  },
};

export const studentsApi = {
  async list(params = {}) {
    const { db, user, student, lecturer } = await getCtx();
    const [{ students, studentIds, links }, { map: userMap }, { map: lecMap }] = await Promise.all([
      fetchScopedContext(db, user, student, lecturer),
      allMap(db, 'users'),
      allMap(db, 'lecturers'),
    ]);
    const [{ list: svs }, { list: revs }, { list: docs }] = await Promise.all([
      fetchByStudentScope(db, 'supervisions', user.role, studentIds),
      fetchByStudentScope(db, 'revisions', user.role, studentIds),
      fetchByStudentScope(db, 'documents', user.role, studentIds),
    ]);

    const q = String(params.q || '').trim().toLowerCase();
    return students
      .filter((s) => !params.status || s.thesis_status === params.status)
      .map((s) => {
        const u = userMap.get(s.user_id);
        const sups = links
          .filter((l) => l.student_id === s.id)
          .map((l) => {
            const lec = lecMap.get(l.lecturer_id);
            const lu = lec ? userMap.get(lec.user_id) : null;
            return { student_id: s.id, lecturer_id: l.lecturer_id, role: l.role, name: lu?.name || '-', email: lu?.email || '', nidn: lec?.nidn || '' };
          })
          .sort((a, b) => a.role.localeCompare(b.role));

        return {
          ...s,
          name: u?.name || '-',
          email: u?.email || '',
          photo_url: u?.photo_url || null,
          supervisors: sups,
          total_supervisions: svs.filter((x) => x.student_id === s.id).length,
          open_revisions: revs.filter((x) => x.student_id === s.id && x.status !== 'selesai').length,
          done_revisions: revs.filter((x) => x.student_id === s.id && x.status === 'selesai').length,
          pending_documents: docs.filter((x) => x.student_id === s.id && x.review_status === 'menunggu').length,
        };
      })
      .filter((s) => !q || `${s.name} ${s.nim} ${s.thesis_title || ''}`.toLowerCase().includes(q))
      .sort((a, b) => a.name.localeCompare(b.name));
  },

  async get(id) {
    const { db, user, student, lecturer } = await getCtx();
    const stSnap = await getDoc(doc(db, 'students', id));
    if (!stSnap.exists()) throw makeError('Mahasiswa tidak ditemukan.', 404);
    const st = { id: stSnap.id, ...stSnap.data() };

    if (user.role === 'mahasiswa' && st.id !== student?.id) throw makeError('Anda tidak memiliki akses.', 403);
    if (user.role === 'dosen') {
      const link = await getDoc(doc(db, 'student_supervisors', `${st.id}_${lecturer?.id}`));
      if (!link.exists()) throw makeError('Anda bukan pembimbing mahasiswa ini.', 403);
    }

    const [uSnap, supervisors, { list: svs }, { list: revs }, { list: docs }, { map: lecMap }, { map: userMap }] = await Promise.all([
      getDoc(doc(db, 'users', st.user_id)),
      getStudentSupervisors(db, st.id),
      allMap(db, 'supervisions', [where('student_id', '==', st.id)]),
      allMap(db, 'revisions', [where('student_id', '==', st.id)]),
      allMap(db, 'documents', [where('student_id', '==', st.id)]),
      allMap(db, 'lecturers'),
      allMap(db, 'users'),
    ]);

    const lecName = (lid) => {
      const l = lecMap.get(lid);
      return (l ? userMap.get(l.user_id)?.name : null) || '-';
    };

    return {
      ...st,
      name: uSnap.data()?.name || '-',
      email: uSnap.data()?.email || '',
      supervisors,
      supervisions: svs.map((x) => ({ ...x, lecturer: lecName(x.lecturer_id) })).sort((a, b) => String(b.date).localeCompare(String(a.date))),
      revisions: revs.map((x) => ({ ...x, lecturer_name: lecName(x.lecturer_id) })).sort((a, b) => String(a.due_date).localeCompare(String(b.due_date))),
      documents: docs.sort((a, b) => Number(b.version) - Number(a.version)),
    };
  },
};

export const lecturersApi = {
  async list(params = {}) {
    const { db } = await getCtx();
    const [{ list: lecturers }, { map: userMap }, { list: links }] = await Promise.all([
      allMap(db, 'lecturers'),
      allMap(db, 'users'),
      allMap(db, 'student_supervisors'),
    ]);
    const q = String(params.q || '').trim().toLowerCase();
    return lecturers
      .filter((l) => !params.status || l.account_status === params.status)
      .map((l) => {
        const u = userMap.get(l.user_id);
        return {
          ...l,
          name: u?.name || '-',
          email: u?.email || '',
          student_count: links.filter((x) => x.lecturer_id === l.id).length,
        };
      })
      .filter((l) => !q || `${l.name} ${l.nidn} ${l.email}`.toLowerCase().includes(q))
      .sort((a, b) => a.name.localeCompare(b.name));
  },
};

async function replaceStudentSupervisors(db, studentId, supervisors = []) {
  if (supervisors.length > 2) throw makeError('Maksimal 2 dosen pembimbing per mahasiswa.', 400);
  const seenLec = new Set();
  const seenRole = new Set();
  for (const s of supervisors) {
    if (!s.lecturerId || !['pembimbing_1', 'pembimbing_2'].includes(s.role)) {
      throw makeError('Data dosen pembimbing tidak valid.', 400);
    }
    if (seenLec.has(s.lecturerId)) throw makeError('Dosen yang sama tidak boleh dipilih dua kali.', 400);
    if (seenRole.has(s.role)) throw makeError('Peran pembimbing tidak boleh duplikat.', 400);
    seenLec.add(s.lecturerId);
    seenRole.add(s.role);
  }

  const { list: existing } = await allMap(db, 'student_supervisors', [where('student_id', '==', studentId)]);
  for (const old of existing) {
    await deleteDoc(doc(db, 'student_supervisors', old.id));
  }
  for (const sup of supervisors) {
    await setDoc(doc(db, 'student_supervisors', `${studentId}_${sup.lecturerId}`), {
      student_id: studentId,
      lecturer_id: sup.lecturerId,
      role: sup.role,
      assigned_at: nowIso(),
    });
  }
}

export const adminApi = {
  async stats() {
    const { db, user } = await getCtx();
    if (user.role !== 'admin') throw makeError('Akses ditolak.', 403);
    const [{ list: students }, { list: lecturers }, { list: svs }] = await Promise.all([
      allMap(db, 'students'),
      allMap(db, 'lecturers'),
      allMap(db, 'supervisions'),
    ]);

    const months = [
      { key: '2026-07', label: 'Jul' },
      { key: '2026-08', label: 'Agu' },
      { key: '2026-09', label: 'Sep' },
      { key: '2026-10', label: 'Okt' },
      { key: '2026-11', label: 'Nov' },
      { key: '2026-12', label: 'Des' },
    ];

    return {
      totalStudents: students.length,
      totalLecturers: lecturers.length,
      activeLecturers: lecturers.filter((l) => l.account_status === 'aktif').length,
      totalSupervisions: svs.length,
      activeStudents: students.filter((s) => s.thesis_status !== 'belum_aktif').length,
      inactiveStudents: students.filter((s) => s.thesis_status === 'belum_aktif').length,
      highProgress: students.filter((s) => Number(s.progress) >= 75).length,
      progressDistribution: [
        { label: '0–24%', count: students.filter((s) => Number(s.progress) < 25).length },
        { label: '25–49%', count: students.filter((s) => Number(s.progress) >= 25 && Number(s.progress) < 50).length },
        { label: '50–74%', count: students.filter((s) => Number(s.progress) >= 50 && Number(s.progress) < 75).length },
        { label: '75–100%', count: students.filter((s) => Number(s.progress) >= 75).length },
      ],
      monthlySupervisions: months.map((m) => ({
        month: m.label,
        count: svs.filter((sv) => String(sv.date).startsWith(m.key)).length,
      })),
    };
  },

  async activity(params = {}) {
    const { db, user } = await getCtx();
    if (user.role !== 'admin') throw makeError('Akses ditolak.', 403);
    const [{ list: logs }, { map: userMap }] = await Promise.all([
      allMap(db, 'activity_logs'),
      allMap(db, 'users'),
    ]);
    const q = String(params.q || '').trim().toLowerCase();
    return logs
      .filter((a) => !params.action || a.action === params.action)
      .map((a) => {
        const u = userMap.get(a.user_id);
        return { ...a, actor_name: u?.name || '-', actor_role: u?.role || '-' };
      })
      .filter((a) => !q || `${a.detail || ''} ${a.actor_name}`.toLowerCase().includes(q))
      .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
  },

  async createStudent(payload) {
    const { db, user } = await getCtx();
    if (user.role !== 'admin') throw makeError('Akses ditolak.', 403);

    const email = String(payload.email || '').trim().toLowerCase();
    const nim = String(payload.nim || '').trim();
    const name = String(payload.name || '').trim();
    const studyProgram = String(payload.studyProgram ?? payload.study_program ?? '').trim();

    const [{ list: existingStudents }, { list: existingUsers }] = await Promise.all([
      allMap(db, 'students', [where('nim', '==', nim)]),
      allMap(db, 'users', [where('email', '==', email)]),
    ]);
    if (existingStudents.length) throw makeError('NIM sudah terdaftar.', 409);
    if (existingUsers.length) throw makeError('Email sudah terdaftar.', 409);

    let uid;
    try {
      uid = await withSecondaryAuth(async (helperAuth) => {
        const cred = await createUserWithEmailAndPassword(helperAuth, email, String(payload.password || 'password123'));
        await signOut(helperAuth);
        return cred.user.uid;
      });
    } catch (e) {
      if (String(e?.code).includes('email-already-in-use')) throw makeError('Email sudah terdaftar.', 409);
      throw makeError('Gagal membuat akun autentikasi mahasiswa.', 400);
    }

    const studentId = newId();
    await setDoc(doc(db, 'users', uid), {
      name,
      email,
      role: 'mahasiswa',
      student_id: studentId,
      photo_url: null,
      created_at: nowIso(),
    });
    await setDoc(doc(db, 'students', studentId), {
      user_id: uid,
      nim,
      study_program: studyProgram,
      thesis_title: payload.thesisTitle || null,
      progress: Number(payload.progress || 0),
      thesis_status: payload.thesisStatus || 'aktif',
      created_at: nowIso(),
    });
    await setDoc(doc(db, 'login_lookup', nim), { email, role: 'mahasiswa' });

    if (Array.isArray(payload.supervisors) && payload.supervisors.length) {
      await replaceStudentSupervisors(db, studentId, payload.supervisors);
    }
    return { id: studentId, name, nim, email };
  },

  async updateStudent(id, payload) {
    const { db, user } = await getCtx();
    if (user.role !== 'admin') throw makeError('Akses ditolak.', 403);

    const stSnap = await getDoc(doc(db, 'students', id));
    if (!stSnap.exists()) throw makeError('Mahasiswa tidak ditemukan.', 404);
    const oldSt = stSnap.data();

    const email = String(payload.email || '').trim().toLowerCase();
    const nim = String(payload.nim || '').trim();
    const name = String(payload.name || '').trim();

    await updateDoc(doc(db, 'users', oldSt.user_id), { name, email });
    await updateDoc(doc(db, 'students', id), {
      nim,
      study_program: String(payload.studyProgram ?? oldSt.study_program).trim(),
      thesis_title: payload.thesisTitle ?? oldSt.thesis_title,
      thesis_status: payload.thesisStatus ?? oldSt.thesis_status,
    });

    if (nim !== oldSt.nim) await deleteDoc(doc(db, 'login_lookup', oldSt.nim)).catch(() => {});
    await setDoc(doc(db, 'login_lookup', nim), { email, role: 'mahasiswa' });

    if (Array.isArray(payload.supervisors)) {
      await replaceStudentSupervisors(db, id, payload.supervisors);
    }
    return { id, name, nim, email };
  },

  async deleteStudent(id) {
    const { db, user } = await getCtx();
    if (user.role !== 'admin') throw makeError('Akses ditolak.', 403);
    await updateDoc(doc(db, 'students', id), { thesis_status: 'belum_aktif' });
    return { id, thesis_status: 'belum_aktif' };
  },

  async setSupervisors(id, supervisors) {
    const { db, user } = await getCtx();
    if (user.role !== 'admin') throw makeError('Akses ditolak.', 403);
    await replaceStudentSupervisors(db, id, supervisors);
    return { id, supervisors };
  },

  async createLecturer(payload) {
    const { db, user } = await getCtx();
    if (user.role !== 'admin') throw makeError('Akses ditolak.', 403);

    const email = String(payload.email || '').trim().toLowerCase();
    const nidn = String(payload.nidn || '').trim();
    const name = String(payload.name || '').trim();

    const [{ list: existingLecs }, { list: existingUsers }] = await Promise.all([
      allMap(db, 'lecturers', [where('nidn', '==', nidn)]),
      allMap(db, 'users', [where('email', '==', email)]),
    ]);
    if (existingLecs.length) throw makeError('NIDN sudah terdaftar.', 409);
    if (existingUsers.length) throw makeError('Email sudah terdaftar.', 409);

    let uid;
    try {
      uid = await withSecondaryAuth(async (helperAuth) => {
        const cred = await createUserWithEmailAndPassword(helperAuth, email, String(payload.password || 'password123'));
        await signOut(helperAuth);
        return cred.user.uid;
      });
    } catch (e) {
      if (String(e?.code).includes('email-already-in-use')) throw makeError('Email sudah terdaftar.', 409);
      throw makeError('Gagal membuat akun autentikasi dosen.', 400);
    }

    const lecturerId = newId();
    await setDoc(doc(db, 'users', uid), {
      name,
      email,
      role: 'dosen',
      lecturer_id: lecturerId,
      photo_url: null,
      created_at: nowIso(),
    });
    await setDoc(doc(db, 'lecturers', lecturerId), {
      user_id: uid,
      nidn,
      account_status: payload.accountStatus || 'aktif',
      created_at: nowIso(),
    });
    await setDoc(doc(db, 'login_lookup', nidn), { email, role: 'dosen' });
    return { id: lecturerId, name, nidn, email };
  },

  async updateLecturer(id, payload) {
    const { db, user } = await getCtx();
    if (user.role !== 'admin') throw makeError('Akses ditolak.', 403);

    const lecSnap = await getDoc(doc(db, 'lecturers', id));
    if (!lecSnap.exists()) throw makeError('Dosen tidak ditemukan.', 404);
    const oldLec = lecSnap.data();

    const email = String(payload.email || '').trim().toLowerCase();
    const nidn = String(payload.nidn || '').trim();
    const name = String(payload.name || '').trim();

    await updateDoc(doc(db, 'users', oldLec.user_id), { name, email });
    await updateDoc(doc(db, 'lecturers', id), {
      nidn,
      account_status: payload.accountStatus ?? oldLec.account_status,
    });

    if (nidn !== oldLec.nidn) await deleteDoc(doc(db, 'login_lookup', oldLec.nidn)).catch(() => {});
    await setDoc(doc(db, 'login_lookup', nidn), { email, role: 'dosen' });
    return { id, name, nidn, email };
  },

  async deleteLecturer(id) {
    const { db, user } = await getCtx();
    if (user.role !== 'admin') throw makeError('Akses ditolak.', 403);
    await updateDoc(doc(db, 'lecturers', id), { account_status: 'nonaktif' });
    return { id, account_status: 'nonaktif' };
  },
};

export const notificationsApi = {
  async list() {
    const { db, user } = await getCtx();
    const { list } = await allMap(db, 'notifications', [where('user_id', '==', user.id)]);
    return list.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
  },

  async markRead(id) {
    const { db } = await getCtx();
    await updateDoc(doc(db, 'notifications', id), { is_read: true });
    return { id, is_read: true };
  },

  async markAllRead() {
    const { db, user } = await getCtx();
    const { list } = await allMap(db, 'notifications', [where('user_id', '==', user.id)]);
    await Promise.all(
      list.filter((n) => !n.is_read).map((n) => updateDoc(doc(db, 'notifications', n.id), { is_read: true })),
    );
    return { ok: true };
  },
};
