// Checks every declaration in the registry and exits non-zero when any of them fails.
//   node scripts/registry-check.mjs          checks registry/declarations/
//   node scripts/registry-check.mjs <dir>    checks another folder of declarations (used by the tests)
import { fileURLToPath } from 'node:url';
import { checkRegistry } from './registry.mjs';

const dir = process.argv[2] ?? fileURLToPath(new URL('../registry/declarations/', import.meta.url));
const results = checkRegistry(dir);

for (const { folder, problems } of results) {
  console.log(`${problems.length ? 'FAIL' : 'ok  '} ${folder}`);
  for (const p of problems) console.log(`       ${p}`);
}
const failed = results.filter((r) => r.problems.length).length;
console.log(`\nregistry-check: ${results.length} declaration(s), ${failed} failed`);
process.exit(failed ? 1 : 0);
