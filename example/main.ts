import { generateVisits } from 'entry-exit-fixtures';

// settings
const visitors = 6;
const percent = 100;
const seed = 42;
// end settings
const result = generateVisits({
  people: visitors,
  faultRate: percent / 100,
  seed: seed,
  faults: [
    'double-entry',
    'missing-exit',
    'offline',
    'replay',
    'missing-entry',
  ],
});
const received = new Set(result.events.map(event => event.id));
const missing = result.truth.filter(event => !received.has(event.id));
console.log(missing.map(event => event.id).join(', '));
