import * as d from '../../src/data/index.js';
const ok=(c,m)=>{ if(!c){console.log('FAIL',m); process.exitCode=1;} };
for (const s of d.students) ok(d.userById(s.user_id)?.role==='mahasiswa','student user '+s.id);
for (const l of d.lecturers) ok(d.userById(l.user_id)?.role==='dosen','lecturer user '+l.id);
for (const s of d.students) ok(d.supervisorsOf(s.id).length<=2,'max 2 '+s.id);
for (const r of d.revisions) ok(d.studentById(r.student_id)&&d.lecturerById(r.lecturer_id),'rev fk '+r.id);
for (const v of d.supervisions) ok(d.studentById(v.student_id)&&d.lecturerById(v.lecturer_id),'sv fk '+v.id);
for (const x of d.documents) ok(d.studentById(x.student_id),'doc fk '+x.id);
const a=d.revisionStats('s-1'); ok(a.total===7&&a.done===4&&a.open===3,'ahmad rev '+JSON.stringify(a));
ok(d.supervisionsOf('s-1').length===8,'ahmad sv');
ok(d.supervisorsOf('s-2').length===2,'siti 2 pembimbing');
ok(d.studentsOf('l-1').length===3,'rizki students '+d.studentsOf('l-1').length);
console.log('Ahmad', d.studentName('s-1'), d.studentById('s-1').progress+'%', d.supervisorsOf('s-1')[0].name, a);

