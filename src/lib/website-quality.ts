import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { qualityGates } from './quality-gates.mjs';
import { loadReport } from './validation-report.mjs';
import pkg from '../../package.json';
import mutation from '../../stryker.config.json';

// Let Node evaluate CommonJS instead of Vite's development ESM runner.
const lighthouse = createRequire(import.meta.url)(resolve('lighthouserc.cjs'));

export const groups = qualityGates(
  pkg.scripts['test:coverage'],
  mutation,
  lighthouse.ci,
);
export const report = loadReport(groups);
