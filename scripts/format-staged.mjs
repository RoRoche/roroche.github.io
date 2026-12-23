import { execFileSync } from 'node:child_process';

import prettier from 'prettier';

const git = (...args) =>
  execFileSync('git', args, {
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
  });

const stagedFiles = git(
  'diff',
  '--cached',
  '--name-only',
  '--diff-filter=ACMR',
  '-z',
)
  .split('\0')
  .filter(Boolean);

const formattableFiles = [];
for (const file of stagedFiles) {
  const info = await prettier.getFileInfo(file, {
    ignorePath: ['.gitignore', '.prettierignore'],
    plugins: ['prettier-plugin-astro'],
  });
  if (!info.ignored && info.inferredParser !== null) {
    formattableFiles.push(file);
  }
}

if (formattableFiles.length === 0) {
  process.exit(0);
}

execFileSync('npx', ['prettier', '--write', ...formattableFiles], {
  stdio: 'inherit',
});

execFileSync('git', ['add', '--', ...formattableFiles], {
  stdio: 'inherit',
});
