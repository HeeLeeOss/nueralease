// Takes a screenshot of one agreeing, one disagreeing and one opaque declaration page (AC-09).
//   node scripts/site-screenshots.mjs          writes to test/screenshots/
// Needs Chrome or Chromium. Set CHROME to its path if it is not found as `chromium`.
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildSite, readRegistry } from './site.mjs';

const OUT = fileURLToPath(new URL('../test/screenshots/', import.meta.url));
const entries = readRegistry();
const opaque = (e) => e.declaration.format.verifiability === 'opaque';
const shots = {
  agree: entries.find((e) => e.verdict.verdict === 'agree' && e.declaration.format.verifiability === 'verifiable'),
  disagree: entries.find((e) => e.verdict.verdict === 'disagree' && !opaque(e)),
  opaque: entries.find((e) => e.verdict.verdict === 'agree' && opaque(e)),
};

const work = mkdtempSync(join(tmpdir(), 'site-shots-'));
const shoot = (name, entry) => new Promise((resolve, reject) => {
  if (!entry) { reject(new Error(`the registry has no declaration for "${name}"`)); return; }
  const page = pathToFileURL(join(work, 'site', 'declarations', entry.folder, 'index.html')).href;
  spawn(process.env.CHROME ?? 'chromium', [
    '--headless', '--disable-gpu', '--hide-scrollbars', '--window-size=1200,1250',
    // Always the light colours, whatever the computer is set to.
    '--blink-settings=preferredColorScheme=1',
    `--user-data-dir=${join(work, name)}`, `--screenshot=${join(OUT, `${name}.png`)}`, page,
  ], { stdio: ['ignore', 'ignore', 'pipe'], timeout: 60_000 })
    .on('error', reject)
    .on('exit', (status) => (status === 0 ? resolve(`${name}.png  ${entry.folder}`) : reject(new Error(`${name}: browser exited with ${status}`))))
    .stderr.resume();
});

try {
  mkdirSync(OUT, { recursive: true });
  buildSite(join(work, 'site'), entries);
  const done = await Promise.all(Object.entries(shots).map(([name, entry]) => shoot(name, entry)));
  console.log(done.join('\n'));
} finally {
  rmSync(work, { recursive: true, force: true, maxRetries: 5 });
}
