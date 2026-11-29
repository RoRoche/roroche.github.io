import assert from 'node:assert/strict';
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
import { test } from 'node:test';

const script = resolve('scripts/check-staged.mjs');
const modules = resolve('node_modules');

test('checks staged content without changing the working tree or index', (t) => {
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

  write('example.js', 'export const value = 1;\n');
  git('add', 'example.js');
  write('example.js', 'export const value=1;\n');
  assert.equal(run().status, 0, 'unstaged formatting must not fail the hook');
  assert.equal(
    git('show', ':example.js').toString(),
    'export const value = 1;\n',
  );

  git('add', 'example.js');
  write('example.js', 'export const value = 1;\n');
  const formatting = run();
  assert.equal(formatting.status, 1);
  assert.match(formatting.stderr, /Prettier: example\.js/);

  write('example.js', 'const unused = 1;\n');
  git('add', 'example.js');
  assert.match(run().stderr, /no-unused-vars/);

  git('rm', '--cached', '-q', 'example.js');
  write('src/styles/site.css', 'a {\n  color: #zzzzzz;\n}\n');
  git('add', 'src/styles/site.css');
  assert.match(run().stderr, /color-no-invalid-hex/);

  git('rm', '--cached', '-q', 'src/styles/site.css');
  write('ignored.js', 'export const value=1;\n');
  git('add', 'ignored.js');
  assert.equal(run().status, 0, 'Prettier ignore rules must be honored');
});
