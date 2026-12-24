# Entry Exit Fixtures example

Run `npm ci && npm run example` from the repository root with Node 22+.
For a separate ESM app, copy main.ts into your app and install this library from the Git tag in the main README. Type-check with TypeScript in NodeNext mode. The playground runs the same calculation.

Keep the seed constant and reduce the fault rate to zero. The clean reference events stay identical. Compare a second scan with a replay of the same ID.

シードを固定し、異常率を0%にすると同一の正解ログを比較できます。別IDの再読取と同一IDの再送を区別しています。

## Compare two deliveries of the same roster

See [custom.ts](custom.ts) for the integration check. 同じ名簿で通常時と遅延時の違いを比較する例です。
