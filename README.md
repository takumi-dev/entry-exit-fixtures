# Entry Exit Fixtures

Entry Exit Fixtures generates synthetic visit logs for testing a TypeScript importer. It gives you a clean reference and a stream with delays, duplicates or missing records, so you can check the visits your code reconstructs.

[Interactive demo](https://takumi-dev.github.io/entry-exit-fixtures/) · [Use cases](#who-can-use-it) · [Quick start](#quick-start) · [Examples](example/) · [API](src/index.ts) · [日本語](README.ja.md) · [MIT](LICENSE)

## Example · What if an exit reaches the server before the entry?

Generate visits for six people with `seed: 42` and a 100% fault rate, one fault per person. One visitor, `guest-3`, stays for an hour while the entry reader is offline.

![The visitor leaves an hour after entering. The entry record arrives one second after the exit record.](docs/late-upload.png)

The occurrence time `at` puts entry first. In delivery order (`receivedAt`), entry arrives **one second after exit**. Can your importer recover the one-hour visit? Across all six people, `truth` has 12 records. Three extra reads or replays and two missing records leave **13 records** in `events`.

In the [demo](https://takumi-dev.github.io/entry-exit-fixtures/), select **Compare 0% and 100% faults**. With faults at 0%, the reference stays unchanged and the delivered stream returns to 12 records.

Save [docs/index.html](docs/index.html) to try it offline. Select **Copy code** to get the TypeScript example with your settings.

## Who can use it?

| Who | Use case |
|---|---|
| QA teams | Reproduce the same failures before and after a fix using a fixed seed. |
| Event app developers | Distinguish a replay of one event ID from a second scan with a new ID. |
| Offline app teams | Test delayed uploads when a reader reconnects. |
| Facility analysts | Measure how missing exits affect headcounts. |
| Municipal IT teams | Test a building access import without using real visitor records. |

## Install

Use an ESM project with Git and Node.js 22+. The Git install runs the TypeScript build. There are no runtime dependencies.

```sh
npm install github:takumi-dev/entry-exit-fixtures#v0.1.0
```

To try it without installing anything, open [docs/index.html](docs/index.html) locally in a browser.

To install from a checkout, run `npm ci` and `npm pack` in the repository. In your app, run `npm install /path/to/entry-exit-fixtures-0.1.0.tgz`.

## Quick start

**Generate `truth` and `events` → collect delivered IDs in a `Set` → report the missing IDs**

Deduplicate received events by ID and compare them with the reference log. List missing event IDs for the importer test.

Save the code as `example.mts` in your app and run `node example.mts` with Node.js 22.18 or later. The final `// =>` shows the expected output.

```ts
import { generateVisits } from 'entry-exit-fixtures';

// 1. Inject one fault per visitor. Keep the seed fixed to repeat the case.
const visitors = 6;
const percent = 100;
const seed = 42;

// 2. Generate a clean reference and a delivery stream together.
const result = generateVisits({
  people: visitors,
  // Convert the percentage to a fraction between 0 and 1.
  faultRate: percent / 100,
  seed: seed,
  // Cycle through these faults. Visitor six gets double-entry again.
  faults: [
    'double-entry',
    'missing-exit',
    'offline',
    'replay',
    'missing-entry',
  ],
});

// 3. Collapse repeated deliveries of the same ID into a single set entry.
const received = new Set(result.events.map(event => event.id));

// 4. Keep reference events whose IDs never arrived.
const missing = result.truth.filter(event => !received.has(event.id));

// Print missing IDs in order of occurrence.
console.log(missing.map(event => event.id).join(', ')); // => guest-5-in, guest-2-out
```

| Setting or value | How to read the result |
|---|---|
| `result.truth.length` | Six visitors with one entry and exit each give 12 reference events. |
| `result.events.length` | 13 deliveries include three extras and two omissions. A total alone hides the losses. |
| `missing` | `guest-5-in` and `guest-2-out` never arrived. The delayed `guest-3-in` did arrive. |
| Set `percent = 0` | The missing list is empty. `join` returns an empty string, so the console prints a blank line. |

This check finds missing IDs. To test order, compare `at` (occurrence) with `receivedAt` (delivery) in `events`. Inspect `result.injected` to see which faults were introduced.

## Compare two deliveries of the same roster

```ts
import { generateVisits } from 'entry-exit-fixtures';
// Share a roster and seed to isolate the effects of delayed delivery.
const common = { people: 4, seed: 77, prefix: 'class-' };
const clean = generateVisits({ ...common, faultRate: 0 });
const delayed = generateVisits({
  ...common,
  faults: ['offline'],
  // Delay entry by two hours so the exit after one hour arrives first.
  offlineMs: 7200000,
});
if (JSON.stringify(clean.truth) !== JSON.stringify(delayed.truth))
  throw Error('Reference changed');
```

## Test a replayed entry

Feed `events` to the importer in delivery order and compare with `truth`. Here the same entry arrives twice. Deduplicating by `id` leaves one entry and one exit. Inspect `injected` for affected people and changes.

Each record identifies a `person`, `device` and `type` (`in` or `out`). `at` records occurrence and `receivedAt` records delivery. Entries are spread over `spreadMs` from `start`, with exits `stayMs` later.

`start` defaults to zero, `spreadMs` to ten minutes and `stayMs` to one hour. `faults` defaults to `double-entry`, `missing-exit` and `offline`. Use `missing-entry` for an absent entry or `replay` for a retransmission.

Save the following block as `example.mts` in your app and run `node example.mts` with Node.js 22.18 or later. The last comment shows the expected output.

```ts
import { generateVisits } from 'entry-exit-fixtures';

const sample = generateVisits({
  people: 1, faults: ['replay'], start: 0, spreadMs: 0, stayMs: 1000,
});

// A replay of the same ID gives three deliveries for two reference events.
console.log(sample.truth.length, sample.events.length, sample.injected[0]?.fault); // => 2 3 replay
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
