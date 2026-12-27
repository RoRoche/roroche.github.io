import { spawnSync } from 'node:child_process';
import { chromium } from '@playwright/test';

const args = ['autorun'];
if (process.argv.includes('--all'))
  args.push('--config=./scripts/lighthouse-all.mjs');
const result = spawnSync('lhci', args, {
  stdio: 'inherit',
  env: {
    ...process.env,
    CHROME_PATH: chromium.executablePath(),
  },
});

if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
