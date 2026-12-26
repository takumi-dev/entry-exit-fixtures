# Entry Exit Fixtures example

入退場記録を取り込む処理のテストに使います。正常な記録と、再送や遅延、記録漏れを含むデータを同じ条件で作れます。

受付端末から受け取った記録を元の記録と照合し、届かなかった入退場記録のIDを表示します。乱数シードを変えずに異常率を0%にすると、同じ来場者の記録がすべて届く場合と比べられます。

Node.js 22以上でリポジトリ直下から `npm ci && npm run example` を実行します。別のESMアプリでは[日本語ガイド](../README.ja.md)に従ってGitタグから導入し、[main.ts](main.ts)をコピーしてTypeScriptのNodeNextモードで型検査します。[デモ](../docs/index.html)でも同じ計算を試せます。

## English

Test an importer with a known set of visits and a second stream containing missing, repeated or delayed events.

Compare a gate terminal’s events with the reference list and print the IDs that never arrived. Keep the seed constant and reduce the fault rate to zero. The clean reference events stay identical. Compare a second scan with a replay of the same ID.

Run `npm ci && npm run example` from the repository root with Node 22+.
For a separate ESM app, copy main.ts into your app and install this library from the Git tag in the main README. Type-check with TypeScript in NodeNext mode. The playground runs the same calculation.

## Compare two deliveries of the same roster

See [custom.ts](custom.ts) for the integration check. 同じ名簿で通常時と遅延時の違いを比較する例です。
