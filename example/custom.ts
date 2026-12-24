import { generateVisits } from 'entry-exit-fixtures';
const common = { people: 4, seed: 77, prefix: 'class-' };
const clean = generateVisits({ ...common, faultRate: 0 });
const delayed = generateVisits({
  ...common,
  faults: ['offline'],
  offlineMs: 7200000,
});
if (JSON.stringify(clean.truth) !== JSON.stringify(delayed.truth))
  throw Error('Reference changed');
