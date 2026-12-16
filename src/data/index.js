import { users } from './users.js';
import { students, lecturers, studentSupervisors } from './students.js';
import { revisions } from './revisions.js';
import { supervisions } from './supervisions.js';
import { documents } from './documents.js';

export * from './users.js';
export * from './students.js';
export * from './supervisions.js';
export * from './revisions.js';
export * from './documents.js';
export * from './notifications.js';
export * from './activity.js';

// Selector sederhana. Setelah T19 diganti pemanggilan API dengan bentuk data yang sama.
export const userById = (id) => users.find((u) => u.id === id);
export const studentById = (id) => students.find((s) => s.id === id);
export const lecturerById = (id) => lecturers.find((l) => l.id === id);

export const studentName = (id) => userById(studentById(id)?.user_id)?.name;
export const lecturerName = (id) => userById(lecturerById(id)?.user_id)?.name;

export const supervisorsOf = (studentId) =>
  studentSupervisors.filter((s) => s.student_id === studentId).map((s) => ({ ...s, name: lecturerName(s.lecturer_id) }));

export const studentsOf = (lecturerId) =>
  studentSupervisors.filter((s) => s.lecturer_id === lecturerId).map((s) => studentById(s.student_id));

export const revisionStats = (studentId) => {
  const list = revisions.filter((r) => r.student_id === studentId);
  const done = list.filter((r) => r.status === 'selesai').length;
  return { total: list.length, done, open: list.length - done };
};

export const supervisionsOf = (studentId) => supervisions.filter((s) => s.student_id === studentId);
export const documentsOf = (studentId) => documents.filter((d) => d.student_id === studentId);
