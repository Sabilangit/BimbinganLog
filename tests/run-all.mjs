import { execFileSync } from 'node:child_process';

const steps = [
  ['tests/unit/data-check.mjs'],
  ['tests/unit/auth-check.mjs'],
  ['--test', 'tests/unit/helpers.test.mjs', 'server/tests/api.test.mjs'],
];

for (const args of steps) {
  console.log(`\n▶ Menjalankan: node ${args.join(' ')}`);
  execFileSync(process.execPath, args, { stdio: 'inherit' });
}

console.log('\n✔ Semua test BimbinganLog lulus.');
