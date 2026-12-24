function integer(
  n: number,
  name: string,
  min = 0,
  max = Number.MAX_SAFE_INTEGER,
) {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new RangeError(name);
  return n;
}
function randomSource(seed: number) {
  let state = integer(seed, 'seed', 0, 4294967295);
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/** An injected change to a clean visit. Replay reuses an ID while double-entry creates another. */
export type Fault =
  'double-entry' | 'missing-exit' | 'offline' | 'replay' | 'missing-entry';
/** Generate up to 100,000 synthetic visitors per call. */
export interface FixtureOptions {
  people: number;
  /** Namespace event and guest IDs to combine independent device runs. */
  prefix?: string;
  /** Unsigned 32-bit seed. Defaults to 1. */
  seed?: number;
  start?: number;
  stayMs?: number;
  /** Window for distributing initial entries. Zero makes everyone arrive together. */
  spreadMs?: number;
  /** Rotate one failure type per participant index. An empty list disables injection. */
  faults?: readonly Fault[];
  /** Probability from 0 through 1. Defaults to 1. Use zero for a clean baseline. */
  faultRate?: number;
  /** Delivery lag for the entry. Defaults to the stay duration plus one second. */
  offlineMs?: number;
}
/** A device reading with separate event and delivery timestamps in milliseconds. */
export interface EventRow {
  id: string;
  person: string;
  at: number;
  type: 'in' | 'out';
  device: string;
  receivedAt: number;
}
/**
 * Create paired reference and observed streams from a single seed.
 * @returns Clean truth in event order, events in delivery order and an injection manifest.
 *
 * @example
 * generateVisits({people:12,seed:42,faults:['offline','missing-exit']})
 */
export function generateVisits(options: FixtureOptions) {
  const {
    people,
    seed = 1,
    start = 0,
    stayMs = 3600000,
    spreadMs = 600000,
    faults = ['double-entry', 'missing-exit', 'offline'],
    faultRate = 1,
    offlineMs = stayMs + 1000,
  } = options;
  integer(people, 'people', 0, 100000);
  integer(start, 'start');
  integer(stayMs, 'stayMs', 2);
  integer(spreadMs, 'spreadMs');
  integer(offlineMs, 'offlineMs', 1);
  integer(start + spreadMs + Math.max(stayMs, offlineMs), 'timeline');
  if (!Number.isFinite(faultRate) || faultRate < 0 || faultRate > 1)
    throw new RangeError('faultRate');
  if (
    faults.some(
      (f) =>
        ![
          'double-entry',
          'missing-exit',
          'offline',
          'replay',
          'missing-entry',
        ].includes(f),
    )
  )
    throw new TypeError('Unknown fault');
  const prefix = options.prefix ?? 'guest-';
  if (!prefix.trim()) throw new TypeError('prefix');
  // Separate streams keep the clean log stable when only the failure rate changes.
  const random = randomSource(seed),
    noise = randomSource((seed ^ 0xfaded) >>> 0);
  const truth: EventRow[] = [],
    events: EventRow[] = [],
    injected: { person: string; fault: Fault; id: string }[] = [];
  for (let i = 0; i < people; i++) {
    const person = prefix + (i + 1);
    const at = start + Math.floor(random() * spreadMs);
    const entry: EventRow = {
      id: person + '-in',
      person,
      at,
      type: 'in',
      device: 'A',
      receivedAt: at,
    };
    const exit: EventRow = {
      id: person + '-out',
      person,
      at: at + stayMs,
      type: 'out',
      device: 'B',
      receivedAt: at + stayMs,
    };
    truth.push({ ...entry }, { ...exit });
    const fault = noise() < faultRate ? faults[i % faults.length] : undefined;
    if (fault)
      injected.push({
        person,
        fault,
        id: fault === 'missing-exit' ? exit.id : entry.id,
      });
    if (fault === 'offline') entry.receivedAt += offlineMs;
    if (fault !== 'missing-entry') events.push(entry);
    if (fault === 'replay') events.push({ ...entry, receivedAt: at + 1 });
    if (fault === 'double-entry')
      events.push({
        ...entry,
        id: entry.id + '-again',
        at: at + 1,
        receivedAt: at + 1,
      });
    if (fault !== 'missing-exit') events.push(exit);
  }
  return {
    truth: truth.sort((a, b) => a.at - b.at),
    events: events.sort((a, b) => a.receivedAt - b.receivedAt),
    injected,
    seed,
  };
}
export type VisitFixture = ReturnType<typeof generateVisits>;
