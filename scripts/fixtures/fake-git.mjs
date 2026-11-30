#!/usr/bin/env node
import { cpSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
writeFileSync(process.env.FAKE_GIT_LOG, JSON.stringify(args));
if (
  args.length !== 4 ||
  args[0] !== 'clone' ||
  args[1] !== '--depth=1' ||
  args[2] !== 'https://github.com/RoRoche/articles.git'
) {
  process.exitCode = 1;
} else {
  cpSync(process.env.FAKE_GIT_SOURCE, args[3], { recursive: true });
  console.log('Fake clone completed');
}
