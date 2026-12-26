import test from 'node:test';
import assert from 'node:assert/strict';
import { generateVisits as gen } from '../dist/index.js';
const p = {
  people: 5,
  seed: 77,
  faults: [
    'double-entry',
    'missing-exit',
    'replay',
    'offline',
    'missing-entry',
  ],
};
test('reproducible', () => assert.deepEqual(gen(p), gen(p)));
test('same truth despite faults', () =>
  assert.deepEqual(gen(p).truth, gen({ ...p, faultRate: 0 }).events));
test('label per corrupted visit', () =>
  assert.equal(gen(p).injected.length, 5));
test('offline in arrives last', () =>
  assert.deepEqual(
    gen(p)
      .events.filter((e) => e.person === 'guest-4')
      .map((e) => e.type),
    ['out', 'in'],
  ));
test('offline entry can arrive on either side of the exit', () => {
  const options = {
    people: 1,
    seed: 77,
    spreadMs: 0,
    stayMs: 1000,
    faults: ['offline'],
  };
  const clean = gen({ ...options, faultRate: 0 });
  for (const [offlineMs, deliveryOrder] of [
    [500, ['in', 'out']],
    [1500, ['out', 'in']],
  ]) {
    const observed = gen({ ...options, offlineMs });
    assert.deepEqual(observed.truth, clean.events);
    assert.deepEqual(observed.events.map(({ type }) => type), deliveryOrder);
    const delayedEntry = observed.events.find(({ type }) => type === 'in');
    assert.deepEqual(delayedEntry, {
      ...clean.events[0],
      receivedAt: clean.events[0].at + offlineMs,
    });
  }
});
test('duplicate ID vs separate scan', () => {
  const e = gen(p).events;
  const ids = (i) =>
    new Set(e.filter((x) => x.person === 'guest-' + i).map((x) => x.id)).size;
  assert.equal(ids(1), 3);
  assert.equal(ids(3), 2);
});
test('truth not mutated', () => {
  const r = gen(p);
  r.events[0].person = 'changed';
  assert.ok(!r.truth.some((t) => t.person === 'changed'));
});
test('missing directions', () => {
  const e = gen(p).events;
  assert.deepEqual(
    e
      .filter((t) => ['guest-2', 'guest-5'].includes(t.person))
      .map((t) => t.type)
      .sort(),
    ['in', 'out'],
  );
});
test('clean empty set', () => assert.deepEqual(gen({ people: 0 }).events, []));
test('invalid options', () => {
  assert.throws(() => gen({ ...p, faultRate: 2 }));
  assert.throws(() => gen({ ...p, faults: ['?'] }));
});
test('prefix applies to both traces', () => {
  const d = gen({ ...p, prefix: 'demo-' });
  for (const e of [...d.events, ...d.truth])
    assert.ok(e.id.startsWith('demo-'));
});
