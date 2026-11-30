import { spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join, resolve } from 'node:path';

const directory = mkdtempSync(join(tmpdir(), 'mutation-git-'));
try {
  const git = join(directory, 'git');
  copyFileSync(resolve('scripts/fixtures/fake-git.mjs'), git);
  chmodSync(git, 0o755);
  const env = {
    ...process.env,
    PATH: `${directory}${delimiter}${process.env.PATH}`,
  };
  delete env.FAKE_GIT_LOG;
  delete env.FAKE_GIT_SOURCE;
  const result = spawnSync(
    process.execPath,
    [
      '--test',
      'scripts/analytics.test.mjs',
      'scripts/staged-test-plan.test.mjs',
      'scripts/sync-articles.test.mjs',
    ],
    { env, stdio: 'inherit' },
  );
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
} finally {
  rmSync(directory, { recursive: true, force: true });
}
