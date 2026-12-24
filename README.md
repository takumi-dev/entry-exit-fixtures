# Entry Exit Fixtures

Generate repeatable check-in failures, delayed delivery and clean reference logs for tests.

[Interactive demo](https://takumi-dev.github.io/entry-exit-fixtures/) · [Examples](example/) · [API](src/index.ts) · [日本語](README.ja.md) · [MIT](LICENSE)

二重入場、退場忘れ、通信断を正解ログ付きで再現します。

## Would your importer survive a delayed entry?

Keep the seed constant and reduce the fault rate to zero. The clean reference events stay identical. Compare a second scan with a replay of the same ID.

**Expected result** — 6 injected faults for 6 people with 12 clean rows.

## Install

Use an ESM project with Git and Node.js 22+. The Git install runs the TypeScript build. There are no runtime dependencies.

```sh
npm install github:takumi-dev/entry-exit-fixtures#v0.1.0
```

To try it without installing anything, open [docs/index.html](docs/index.html) locally in a browser.

## Quick start

```ts
import { generateVisits } from 'entry-exit-fixtures';

const visitors = 6;
const percent = 100;
const seed = 42;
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
console.log(result);
```

## Compare two deliveries of the same roster

```ts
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
```

## API and limits

`generateVisits`

Use non-negative integer milliseconds for timestamps and durations. truth is sorted by event time and events by receivedAt. Each selected person gets one fault from a rotating list. A replay keeps the ID. A double entry creates a new ID. Offline delivery delays the entry by offlineMs, by default one second beyond the stay. The seeded generator is for fixtures only. Use different prefixes before combining runs. Limit each call to 100,000 people.

| Setting | Behavior |
|---|---|
| `prefix` | Namespace event and guest IDs to combine independent device runs. |
| `seed` | Unsigned 32-bit seed. Defaults to 1. |
| `spreadMs` | Window for distributing initial entries. Zero makes everyone arrive together. |
| `faults` | Rotate one failure type per participant index. An empty list disables injection. |
| `faultRate` | Probability from 0 through 1. Defaults to 1. Use zero for a clean baseline. |
| `offlineMs` | Delivery lag for the entry. Defaults to the stay duration plus one second. |

## Development

Run the following from a clean checkout.

```sh
npm ci
npm test
npm run check:examples
npm run example
npm pack --dry-run
```

The [playground](docs/index.html) bundles the library and the [main example](example/main.ts). Run `npm run build` after edits. See [contributing](CONTRIBUTING.md) for test and privacy guidelines.

The generated TypeScript declarations include usage examples. CI type-checks the examples and executes both sample programs.
