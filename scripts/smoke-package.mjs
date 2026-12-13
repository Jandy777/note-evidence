import { execFileSync, execSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const npmCli = process.env.npm_execpath;
assert(npmCli, 'Run npm run smoke:package.');
const root = process.cwd();
const runNpm = (args, cwd, cache) => execFileSync(process.execPath,
  [npmCli, ...args], { cwd, encoding: 'utf8', env: { ...process.env, npm_config_cache: cache } });
const dir = mkdtempSync(join(tmpdir(), 'note-evidence-smoke-'));
try {
  const cache = join(dir, 'cache');
  const [pack] = JSON.parse(runNpm(['pack', '--json', '--offline', '--ignore-scripts',
    '--pack-destination', dir], root, cache));
  const files = new Set(pack.files.map(file => file.path));
  for (const path of ['LICENSE','README.md','src/index.js','bin/note-evidence.js']) assert(files.has(path), path);
  assert([...files].every(path => !/^\.(git|env)|^node_modules\/|^mcp\/|^demo\//.test(path)));
  const consumer = join(dir, 'consumer');
  mkdirSync(consumer);
  writeFileSync(join(consumer, 'package.json'), '{"name":"note-evidence-smoke","version":"1.0.0","private":true}');
  runNpm(['install', join(dir, pack.filename), '--offline', '--ignore-scripts', '--no-audit','--no-fund',
    '--no-package-lock'], consumer, cache);
  const sample = 'TODO: Verify the release notes by 2027-02-12.\n';
  const shim = join(consumer, 'node_modules', '.bin', 'note-evidence');
  const args = ['--date', '2027-02-10', '-'];
  const opts = { cwd: consumer, input: sample, encoding: 'utf8' };
  const raw = process.platform === 'win32'
    ? execSync(`"${shim}.cmd" ${args.join(' ')}`, opts)
    : execFileSync(shim, args, opts);
  assert.equal(JSON.parse(raw).commitments[0].due, '2027-02-12');
  execFileSync(process.execPath, ['--input-type=module', '-e',
    'import {classify} from "note-evidence"; if (typeof classify !== "function") process.exit(1)'], { cwd: consumer });
  console.log(`Packed ${pack.name} ${pack.version}; clean offline install, ESM import and ${process.platform} CLI passed.`);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
