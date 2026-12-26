# Entry Exit Fixtures

入退場システムのテスト用に、架空の利用者の記録を作るTypeScriptライブラリです。正しい時系列と、遅延・重複・欠落などを含む受信データを一緒に作れるので、取り込み結果を正解と照合できます。

[デモを試す](https://takumi-dev.github.io/entry-exit-fixtures/?lang=ja) · [利用者と活用例](#利用者と活用例) · [使い方](#基本の使い方) · [English](README.md) · [API](src/index.ts) · [サンプル](example/) · [MIT](LICENSE)

## 使用例　退場のあとに入場記録が届いたら？

6人分の記録を作り、1人ずつに異常を加えます（`seed: 42`、異常率100%）。そのうち `guest-3` は1時間滞在しましたが、入場端末がオフラインでした。

![guest-3は入場の1時間後に退場。受信した順は逆で、退場記録の1秒後に入場記録が到着。](docs/late-upload.ja.png)

発生時刻 `at` では入場が先ですが、受信時刻 `receivedAt` では **退場の1秒後** に入場記録が届きます。この順で取り込んでも1時間の滞在を復元できるかをテストできます。6人分の正解 `truth` は12件。受信データ `events` は重複・再送で3件増え、欠落で2件減って **13件** です。

[デモ](https://takumi-dev.github.io/entry-exit-fixtures/?lang=ja)で「異常率0%と100%を比較」を押してください。異常率を0%に戻すと、正解は変わらず、受信データも12件に戻ります。

[docs/index.html](docs/index.html) を保存するとオフラインでも試せます。設定に合わせて変わるサンプルは「コードをコピー」で取得できます。

## 利用者と活用例

| 利用者 | 活用例 |
|---|---|
| QA担当者 | 同じ乱数シードを使い、修正前後に同じ順序で異常を再現する。 |
| イベント会社の開発者 | 同じIDの再送と、別IDでの二重読み取りを区別できるか検証する。 |
| オフライン対応アプリの開発者 | 端末が再接続し、過去の記録が後から届くケースを試す。 |
| 施設のデータ分析担当者 | 退場漏れがあると在場人数の集計にどの程度差が出るか調べる。 |
| 自治体のシステム導入担当者 | 実際の来庁者情報を使わず、入退館データの取り込み試験を行う。 |

## 導入

Gitからの導入時にTypeScriptをビルドします。実行時の外部依存はありません。アプリに組み込む場合はGitとNode.js 22以上を用意し、ESMのプロジェクトで次を実行してください。

```sh
npm install github:takumi-dev/entry-exit-fixtures#v0.1.0
```

手元のソースから使う場合は、リポジトリ直下で `npm ci`、`npm pack` の順に実行します。アプリのフォルダで `npm install /path/to/entry-exit-fixtures-0.1.0.tgz` を実行してください。

## 基本の使い方

**正解 `truth` と受信記録 `events` を作る → 受信IDを `Set` にする → 届かなかったIDだけを抽出**

受信したデータから同じIDの再送を除き、正常な記録と照合します。届いていない記録のIDを一覧にして、取り込みテストの結果と比較できます。

導入先のアプリで、次のコードを `example.mts` に保存し、Node.js 22.18以降で `node example.mts` を実行してください。末尾の `// =>` が期待する出力です。

```ts
import { generateVisits } from 'entry-exit-fixtures';

// 1. 6人に1件ずつ異常を入れる。seed を固定して同じケースを再現する。
const visitors = 6;
const percent = 100;
const seed = 42;

// 2. 正常な履歴と、異常を含む受信データを同時に作る。
const result = generateVisits({
  people: visitors,
  // 画面の100%をライブラリが受け取る0〜1の割合に変換する。
  faultRate: percent / 100,
  seed: seed,
  // 異常はこの順で割り当てる。6人目は先頭の double-entry に戻る。
  faults: [
    'double-entry',
    'missing-exit',
    'offline',
    'replay',
    'missing-entry',
  ],
});

// 3. 同じIDの再送は何回来ても1つにまとめる。
const received = new Set(result.events.map(event => event.id));

// 4. 正解のうち、受信したIDの集合に存在しないものだけを残す。
const missing = result.truth.filter(event => !received.has(event.id));

// 不足した記録のIDを発生時刻順に表示する。
console.log(missing.map(event => event.id).join(', ')); // => guest-5-in, guest-2-out
```

| 条件・確認箇所 | 結果の読み方 |
|---|---|
| `result.truth.length` | 6人に入場と退場が各1件で計12件。これが比較の基準です。 |
| `result.events.length` | 受信は13件。増えた3件と欠けた2件が混在し、総数だけでは欠落を見抜けません。 |
| `missing` | `guest-5-in` と `guest-2-out` が未着です。遅れて届いた `guest-3-in` は含まれません。 |
| `percent = 0` | `missing` は空配列。`join` は空文字列を返すため、コンソールには空行が出ます。 |

この照合で分かるのは未着のIDです。受信順の逆転を調べるには `events` の `at`（発生時刻）と `receivedAt`（受信時刻）を比較します。どの異常を意図的に入れたかは `result.injected` で確認できます。

## 同じ名簿で通常時と遅延時の違いを比較する

```ts
import { generateVisits } from 'entry-exit-fixtures';
// 人数と乱数シードを共通にし、異常を入れた場合だけを比較する。
const common = { people: 4, seed: 77, prefix: 'class-' };
const clean = generateVisits({ ...common, faultRate: 0 });
const delayed = generateVisits({
  ...common,
  faults: ['offline'],
  // 入場の送信を2時間遅らせ、1時間後の退場が先に届くようにする。
  offlineMs: 7200000,
});
if (JSON.stringify(clean.truth) !== JSON.stringify(delayed.truth))
  throw Error('比較用の記録が変わりました');
```

## 再送があっても入場が1回になるか試す

`events` を受信順に取り込んで、結果を正常時の `truth` と比べます。下の例では同じ入場記録が2回届きます。`id` で重複を除くと入退場が1回ずつ残ります。`injected` で対象者と変更内容を確認できます。

各行の `person` は利用者、`device` は端末、`type` は入場（`in`）か退場（`out`）、`at` は発生時刻、`receivedAt` は受信時刻です。`start` から `spreadMs` の間に入場し、`stayMs` 後に退場します。

`start` の既定は0、`spreadMs` は10分、`stayMs` は1時間です。`faults` の既定は二重入場（`double-entry`）、退場漏れ（`missing-exit`）、送信遅延（`offline`）です。入場漏れ（`missing-entry`）と再送（`replay`）も指定できます。

次の例をアプリのフォルダに `example.mts` として保存し、Node.js 22.18以降で `node example.mts` を実行すると、末尾のコメントと同じ結果になります。

```ts
import { generateVisits } from 'entry-exit-fixtures';

const sample = generateVisits({
  people: 1, faults: ['replay'], start: 0, spreadMs: 0, stayMs: 1000,
});

// 同じIDが再送されるため、正解2件に対して受信は3件になる。
console.log(sample.truth.length, sample.events.length, sample.injected[0]?.fault); // => 2 3 replay
```

## APIと制約

`generateVisits`

時刻と所要時間は0以上の整数（ミリ秒）で指定します。元の記録 `truth` は発生時刻順、受信した `events` は `receivedAt` 順です。再送は同じID、二重入場は別のIDを使います。シード付きの生成器はテスト専用で、1回の上限は10万人です。

| 設定 | 動作 |
|---|---|
| `prefix` | 複数の端末や試行をまとめるとき、イベントと来場者のIDを区別する接頭辞。 |
| `seed` | 符号なし32ビット整数。既定は1。 |
| `spreadMs` | 最初の入場を分散させる時間。0で全員同時に到着。 |
| `faults` | 対象者ごとに一覧から順番に異常を1種類割り当てます。空配列で無効。 |
| `faultRate` | 異常を加える確率（0〜1）。既定は1。正常な比較用データは0。 |
| `offlineMs` | 入場記録の送信遅延。既定は滞在時間に1秒を加えた長さ。 |

## 開発と動作確認

リポジトリ直下で実行します。

```sh
npm ci
npm test
npm run check:examples
npm run example
npm pack --dry-run
```

[デモ](docs/index.html)にはライブラリと[基本例](example/main.ts)が含まれます。変更後は `npm run build` で再生成してください。生成されるTypeScriptの型宣言にも使用例が含まれます。CIで使用例の型検査と基本例・応用例の実行を行います。[開発ガイド](CONTRIBUTING.md)にテストと個人情報の取り扱いをまとめています。
