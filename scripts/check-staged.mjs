import { execFileSync } from 'node:child_process';
import { extname, resolve } from 'node:path';
import { ESLint } from 'eslint';
import prettier from 'prettier';
import stylelint from 'stylelint';

const git = (...args) =>
  execFileSync('git', args, { maxBuffer: 32 * 1024 * 1024 });

const files = git('diff', '--cached', '--name-only', '--diff-filter=ACMR', '-z')
  .toString('utf8')
  .split('\0')
  .filter(Boolean);

let failed = false;
let eslint;
let eslintFormatter;

for (const file of files) {
  const extension = extname(file);
  const info = await prettier.getFileInfo(file, {
    ignorePath: ['.gitignore', '.prettierignore'],
    plugins: ['prettier-plugin-astro'],
  });
  const checkFormat = !info.ignored && info.inferredParser !== null;
  const checkEslint = ['.js', '.mjs', '.cjs', '.ts', '.astro'].includes(
    extension,
  );
  const checkStylelint = file.startsWith('src/styles/') && extension === '.css';

  if (!checkFormat && !checkEslint && !checkStylelint) continue;

  const content = git('show', `:${file}`).toString('utf8');

  if (checkFormat) {
    const config = await prettier.resolveConfig(file);
    if (!(await prettier.check(content, { ...config, filepath: file }))) {
      console.error(`Prettier: ${file} is not formatted.`);
      failed = true;
    }
  }

  if (checkEslint) {
    eslint ??= new ESLint();
    eslintFormatter ??= await eslint.loadFormatter();
    const results = await eslint.lintText(content, {
      filePath: resolve(file),
      warnIgnored: false,
    });
    if (results.some((result) => result.errorCount || result.warningCount)) {
      console.error(eslintFormatter.format(results));
      failed = true;
    }
  }

  if (checkStylelint) {
    const result = await stylelint.lint({
      code: content,
      codeFilename: resolve(file),
      maxWarnings: 0,
    });
    if (result.errored || result.maxWarningsExceeded) {
      console.error(result.report);
      failed = true;
    }
  }
}

if (failed) process.exitCode = 1;
