import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { qualityGates } from './quality-gates.mjs';
import { loadLinks, loadReport } from './validation-report.mjs';
import pkg from '../../package.json';
import mutation from '../../stryker.config.json';

// Let Node evaluate CommonJS instead of Vite's development ESM runner.
const lighthouse = createRequire(import.meta.url)(resolve('lighthouserc.cjs'));

export const groups = qualityGates(
  pkg.scripts['test:coverage'],
  mutation,
  lighthouse.ci,
);
export const collect = lighthouse.ci.collect;
export const assertions = lighthouse.ci.assert.assertions;
export const validation = loadReport(groups, collect);
export const links = loadLinks();
export const report = validation
  ? { ...validation.report, ...validation.summary, ...(links ? { links } : {}) }
  : null;
