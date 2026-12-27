import { execFileSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
} from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { stagedTestPlan } from './staged-test-plan.mjs';

const git = (...args) =>
  execFileSync('git', args, { maxBuffer: 32 * 1024 * 1024 });
const files = git(
  'diff',
  '--cached',
  '--name-only',
  '--no-renames',
  '--diff-filter=ACMRD',
  '-z',
)
  .toString('utf8')
  .split('\0')
  .filter(Boolean);
const plan = stagedTestPlan(files);

if (plan.browser || plan.unitTests.length > 0) {
  const snapshot = mkdtempSync(join(tmpdir(), 'site-staged-'));
  try {
    git('checkout-index', '--all', `--prefix=${snapshot}/`);
    symlinkSync(resolve('node_modules'), join(snapshot, 'node_modules'), 'dir');
    const env = { ...process.env };
    for (const key of Object.keys(env)) {
      if (key.startsWith('GIT_')) delete env[key];
    }
    const run = (command, args) => {
      console.log(`\nStaged tests: ${command} ${args.join(' ')}`);
      execFileSync(command, args, { cwd: snapshot, env, stdio: 'inherit' });
    };
    const tests = plan.unitTests.includes('scripts/*.test.mjs')
      ? ['scripts/*.test.mjs']
      : plan.unitTests.filter((file) => existsSync(join(snapshot, file)));
    if (tests.length > 0) run(process.execPath, ['--test', ...tests]);
    if (plan.browser) {
      // Both case studies link to this article in the isolated build.
      let fixture = join(
        snapshot,
        'src/content/articles/why-quality-makes-you-faster.md',
      );
      while (existsSync(fixture)) {
        fixture = fixture.replace(/\.md$/, '-fixture.md');
      }
      copyFileSync(
        join(snapshot, 'tests/fixtures/testing-article.md'),
        fixture,
      );
      const server = createServer();
      await new Promise((resolveListen, reject) => {
        server.once('error', reject);
        server.listen(0, '127.0.0.1', resolveListen);
      });
      env.PLAYWRIGHT_PRECOMMIT_PORT = String(server.address().port);
      await new Promise((resolveClose, reject) =>
        server.close((error) => (error ? reject(error) : resolveClose())),
      );
      run('npm', ['run', 'build']);
      run('npm', ['run', 'audit:seo']);
      run('npm', ['run', 'test:e2e']);
    }
  } finally {
    rmSync(snapshot, { recursive: true, force: true });
  }
}
