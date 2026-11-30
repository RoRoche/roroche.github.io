import { execFileSync, spawnSync } from 'node:child_process';
import {
  mkdtempSync,
  mkdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const script = resolve('scripts/check-staged.mjs');
const modules = resolve('node_modules');

export function createStagedRepository(t) {
  const directory = mkdtempSync(join(tmpdir(), 'check-staged-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')),
  );
  const git = (...args) =>
    execFileSync('git', args, { cwd: directory, env, stdio: 'pipe' });
  const run = () =>
    spawnSync(process.execPath, [script], {
      cwd: directory,
      env,
      encoding: 'utf8',
    });
  const write = (path, content) =>
    writeFileSync(join(directory, path), content);

  git('init', '-q');
  symlinkSync(modules, join(directory, 'node_modules'), 'dir');
  write('.gitignore', 'node_modules/\n');
  write('.prettierignore', 'ignored.js\n');
  write(
    'eslint.config.mjs',
    "export default [{ files: ['**/*.js'], rules: { 'no-unused-vars': 'error' } }];\n",
  );
  write('.stylelintrc.json', '{"rules":{"color-no-invalid-hex":true}}\n');
  mkdirSync(join(directory, 'src/styles'), { recursive: true });

  return { git, run, write };
}
