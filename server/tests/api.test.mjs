import test, { describe, before, after } from 'node:test';
import assert from 'node:assert/strict';

process.env.SQLITE_PATH = ':memory:';
process.env.SESSION_SECRET = 'test-secret-for-api-tests-only';

const { createApp } = await import('../index.js');
const { closeDb } = await import('../db/index.js');
const { IDS } = await import('../db/seed.js');

let server;
let baseUrl;

async function req(path, { method = 'GET', body, cookie, headers = {} } = {}) {
  const opts = { method, headers: { ...headers } };
  if (cookie) opts.headers.Cookie = cookie;
  if (body instanceof FormData) {
    opts.body = body;
  } else if (body !== undefined) {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(body);
  }
  const res = await fetch(`${baseUrl}${path}`, opts);
  const setCookie = res.headers.get('set-cookie');
  const raw = await res.text();
  let data = null;
  try {
    data = JSON.parse(raw);
  } catch {
    data = raw;
  }
  return { status: res.status, data, setCookie, headers: res.headers };
}

async function loginAs(identifier, password = 'password123', remember = false) {
  const res = await req('/api/auth/login', {
    method: 'POST',
    body: { identifier, password, remember },
  });
  assert.equal(res.status, 200, `Login gagal untuk ${identifier}: ${JSON.stringify(res.data)}`);
  assert.ok(res.setCookie?.includes('bimbinganlog.sid='), 'Set-Cookie session wajib ada');
  assert.ok(res.setCookie?.toLowerCase().includes('httponly'), 'Cookie wajib httpOnly');
  const cookie = res.setCookie.split(';')[0];
  return { cookie, user: res.data };
}

describe('BimbinganLog API Integration Tests', () => {
  before(async () => {
    const app = await createApp({ seedIfEmpty: true });
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) await new Promise((r) => server.close(r));
    await closeDb();
  });

  test('Auth: login 3 peran, tolak kredensial salah/kosong, tolak dosen nonaktif', async () => {
    const empty = await req('/api/auth/login', { method: 'POST', body: { identifier: '', password: '' } });
    assert.equal(empty.status, 400);

    const bad = await req('/api/auth/login', { method: 'POST', body: { identifier: '2201010101', password: 'salah' } });
    assert.equal(bad.status, 401);
    assert.equal(bad.data.error, 'Email/NIM atau password salah.');

    const inactive = await req('/api/auth/login', { method: 'POST', body: { identifier: 'hendra.g@kampus.ac.id', password: 'password123' } });
    assert.equal(inactive.status, 403);

    const mhs = await loginAs('2201010101');
    assert.equal(mhs.user.role, 'mahasiswa');
    assert.equal(mhs.user.name, 'Ahmad Fauzi');

    const me = await req('/api/auth/me', { cookie: mhs.cookie });
    assert.equal(me.status, 200);
    assert.equal(me.data.progress, 65);
    assert.equal(me.data.nim, '2201010101');

    const dsn = await loginAs('0410058801');
    assert.equal(dsn.user.role, 'dosen');

    const adm = await loginAs('admin.ti@kampus.ac.id');
    assert.equal(adm.user.role, 'admin');
  });

  test('Keamanan & RBAC: endpoint terproteksi menolak akses tanpa izin', async () => {
    const unauth = await req('/api/supervisions');
    assert.equal(unauth.status, 401);

    const mhs = await loginAs('2201010101');
    const admRes = await req('/api/admin/stats', { cookie: mhs.cookie });
    assert.equal(admRes.status, 403);

    const createRev = await req('/api/revisions', {
      method: 'POST',
      cookie: mhs.cookie,
      body: { studentId: IDS.students.s1, title: 'X', description: 'X', chapter: 'Bab 1', dueDate: '2026-12-30' },
    });
    assert.equal(createRev.status, 403);

    // Ahmad (s1) tidak boleh membaca detail bimbingan Siti (sv-9)
    const otherSv = await req('/api/supervisions/50000000-0000-4000-8000-000000000009', { cookie: mhs.cookie });
    assert.equal(otherSv.status, 404);

    // Dr. Ratna (l2) tidak boleh melihat Budi? Ratna pembimbing Budi, tapi bukan pembimbing Ahmad (s1)
    const ratna = await loginAs('ratna.w@kampus.ac.id');
    const ahmadDetail = await req(`/api/students/${IDS.students.s1}`, { cookie: ratna.cookie });
    assert.equal(ahmadDetail.status, 403);
  });

  test('Mahasiswa: tambah catatan bimbingan, lihat detail, ubah status revisi (blokir selesai)', async () => {
    const mhs = await loginAs('2201010101');

    const invalidSv = await req('/api/supervisions', {
      method: 'POST',
      cookie: mhs.cookie,
      body: { date: '', type: 'Bab 4', topic: '', discussion: '' },
    });
    assert.equal(invalidSv.status, 400);

    const created = await req('/api/supervisions', {
      method: 'POST',
      cookie: mhs.cookie,
      body: {
        date: '2026-12-17',
        type: 'Bab 4',
        topic: 'Pengujian integrasi backend',
        discussion: 'Membahas seluruh endpoint API BimbinganLog.',
        lecturerNotes: 'Siapkan dokumentasi uji.',
      },
    });
    assert.equal(created.status, 200);
    assert.equal(created.data.status, 'menunggu');

    const detail = await req(`/api/supervisions/${created.data.id}`, { cookie: mhs.cookie });
    assert.equal(detail.status, 200);
    assert.equal(detail.data.topic, 'Pengujian integrasi backend');

    // Ubah status revisi r-7 menjadi sedang_dikerjakan (ok), lalu selesai (403 untuk mahasiswa)
    const revId = '60000000-0000-4000-8000-000000000007';
    const updOk = await req(`/api/revisions/${revId}/status`, {
      method: 'PATCH',
      cookie: mhs.cookie,
      body: { status: 'sedang_dikerjakan' },
    });
    assert.equal(updOk.status, 200);
    assert.equal(updOk.data.status, 'sedang_dikerjakan');

    const updForbidden = await req(`/api/revisions/${revId}/status`, {
      method: 'PATCH',
      cookie: mhs.cookie,
      body: { status: 'selesai' },
    });
    assert.equal(updForbidden.status, 403);
  });

  test('Dokumen & Multi-pembimbing: upload PDF/DOCX, tolak format salah, Pembimbing 2 komentar saja & Pembimbing 1 finalisasi', async () => {
    const siti = await loginAs('siti.rahmawati@kampus.ac.id');

    // Format .txt ditolak
    const badForm = new FormData();
    badForm.append('file', new Blob(['hello'], { type: 'text/plain' }), 'catatan.txt');
    const badRes = await req('/api/documents', { method: 'POST', cookie: siti.cookie, body: badForm });
    assert.equal(badRes.status, 400);

    // Format .pdf diterima dan versi naik ke 2
    const goodForm = new FormData();
    goodForm.append('file', new Blob(['%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF'], { type: 'application/pdf' }), 'Skripsi_Siti_v2.pdf');
    const upRes = await req('/api/documents', { method: 'POST', cookie: siti.cookie, body: goodForm });
    assert.equal(upRes.status, 200);
    assert.equal(upRes.data.version, 2);
    assert.equal(upRes.data.reviewStatus, 'menunggu');

    // Kedua pembimbing melihat Siti di daftar mahasiswa
    const p1 = await loginAs('m.rizki@kampus.ac.id');
    const p2 = await loginAs('ratna.w@kampus.ac.id');
    const p1Students = await req('/api/students', { cookie: p1.cookie });
    const p2Students = await req('/api/students', { cookie: p2.cookie });
    assert.ok(p1Students.data.some((s) => s.id === IDS.students.s2));
    assert.ok(p2Students.data.some((s) => s.id === IDS.students.s2));

    // Pembimbing 2 hanya boleh berkomentar, ditolak 403 saat mencoba Setujui
    const p2Review = await req(`/api/documents/${upRes.data.id}/review`, {
      method: 'POST',
      cookie: p2.cookie,
      body: { decision: 'disetujui', comment: 'Saya setuju.' },
    });
    assert.equal(p2Review.status, 403);

    const p2Comment = await req(`/api/documents/${upRes.data.id}/comments`, {
      method: 'POST',
      cookie: p2.cookie,
      body: { comment: 'Perbaiki spasi di Bab 2.' },
    });
    assert.equal(p2Comment.status, 200);

    // Pembimbing 1 menyetujui dokumen
    const p1Review = await req(`/api/documents/${upRes.data.id}/review`, {
      method: 'POST',
      cookie: p1.cookie,
      body: { decision: 'disetujui', comment: 'Sudah lengkap dan disetujui.' },
    });
    assert.equal(p1Review.status, 200);
    assert.equal(p1Review.data.review_status, 'disetujui');

    // Download dokumen berhasil
    const dl = await fetch(`${baseUrl}/api/documents/${upRes.data.id}/download`, {
      headers: { Cookie: siti.cookie },
    });
    assert.equal(dl.status, 200);
  });

  test('Dosen: tambah revisi dengan tenggat & tandai revisi selesai', async () => {
    const p1 = await loginAs('m.rizki@kampus.ac.id');
    const created = await req('/api/revisions', {
      method: 'POST',
      cookie: p1.cookie,
      body: {
        studentId: IDS.students.s1,
        title: 'Lengkapi daftar pustaka',
        description: 'Gunakan format IEEE secara konsisten.',
        chapter: 'Daftar Pustaka',
        dueDate: '2026-12-30',
        priority: 'tinggi',
      },
    });
    assert.equal(created.status, 200);
    assert.equal(created.data.status, 'belum_dikerjakan');

    const doneRes = await req(`/api/revisions/${created.data.id}/status`, {
      method: 'PATCH',
      cookie: p1.cookie,
      body: { status: 'selesai' },
    });
    assert.equal(doneRes.status, 200);
    assert.equal(doneRes.data.status, 'selesai');
  });

  test('Admin: CRUD mahasiswa/dosen, 409 duplikat, batas 2 pembimbing (400), stats & activity', async () => {
    const adm = await loginAs('admin.ti@kampus.ac.id');

    // Tambah mahasiswa baru
    const mhsCreate = await req('/api/admin/students', {
      method: 'POST',
      cookie: adm.cookie,
      body: {
        name: 'Fajar Nugroho',
        nim: '2201010199',
        email: 'fajar.n@kampus.ac.id',
        studyProgram: 'Teknologi Informasi',
        thesisTitle: 'Optimasi Query PostgreSQL',
        thesisStatus: 'aktif',
      },
    });
    assert.equal(mhsCreate.status, 200);

    // Duplikat NIM → 409
    const dupNim = await req('/api/admin/students', {
      method: 'POST',
      cookie: adm.cookie,
      body: {
        name: 'Duplikat',
        nim: '2201010199',
        email: 'unik@kampus.ac.id',
        studyProgram: 'Teknologi Informasi',
      },
    });
    assert.equal(dupNim.status, 409);

    // Penugasan 3 pembimbing → 400
    const threeSup = await req(`/api/admin/students/${mhsCreate.data.id}/supervisors`, {
      method: 'PUT',
      cookie: adm.cookie,
      body: {
        supervisors: [
          { lecturerId: IDS.lecturers.l1, role: 'pembimbing_1' },
          { lecturerId: IDS.lecturers.l2, role: 'pembimbing_2' },
          { lecturerId: IDS.lecturers.l3, role: 'pembimbing_1' },
        ],
      },
    });
    assert.equal(threeSup.status, 400);

    // Dosen sama dua kali → 400
    const sameLec = await req(`/api/admin/students/${mhsCreate.data.id}/supervisors`, {
      method: 'PUT',
      cookie: adm.cookie,
      body: {
        supervisors: [
          { lecturerId: IDS.lecturers.l1, role: 'pembimbing_1' },
          { lecturerId: IDS.lecturers.l1, role: 'pembimbing_2' },
        ],
      },
    });
    assert.equal(sameLec.status, 400);

    // Penugasan valid 2 pembimbing
    const okSup = await req(`/api/admin/students/${mhsCreate.data.id}/supervisors`, {
      method: 'PUT',
      cookie: adm.cookie,
      body: {
        supervisors: [
          { lecturerId: IDS.lecturers.l1, role: 'pembimbing_1' },
          { lecturerId: IDS.lecturers.l2, role: 'pembimbing_2' },
        ],
      },
    });
    assert.equal(okSup.status, 200);
    assert.equal(okSup.data.supervisors.length, 2);

    // Stats & activity
    const stats = await req('/api/admin/stats', { cookie: adm.cookie });
    assert.equal(stats.status, 200);
    assert.ok(stats.data.totalStudents >= 6);

    const activity = await req('/api/admin/activity', { cookie: adm.cookie });
    assert.equal(activity.status, 200);
    assert.ok(activity.data.some((a) => a.action === 'setujui_dokumen'));
    assert.ok(activity.data.some((a) => a.action === 'catatan_baru'));

    // Notifikasi dibaca
    const notes = await req('/api/notifications', { cookie: adm.cookie });
    assert.equal(notes.status, 200);
    if (notes.data.length) {
      const readRes = await req(`/api/notifications/${notes.data[0].id}/read`, { method: 'PATCH', cookie: adm.cookie });
      assert.equal(readRes.status, 200);
      assert.equal(readRes.data.is_read, true);
    }
  });
});
