# Entry Exit Fixtures

二重入場、退場忘れ、通信断を正解ログ付きで再現します。

[デモを試す](https://takumi-dev.github.io/entry-exit-fixtures/) · [英語版とAPI](README.md) · [サンプル](example/) · [MIT](LICENSE)

## 使い方

シードを固定し、異常率を0%にすると同一の正解ログを比較できます。別IDの再読取と同一IDの再送を区別しています。

初期値での結果は「6人に6件の異常を注入。正解データは12行」です。

`docs/index.html` はブラウザだけで試せます。アプリに組み込む場合はGitとNode.js 22以上を用意し、ESMのプロジェクトで次を実行してください。

```sh
npm install github:takumi-dev/entry-exit-fixtures#v0.1.0
```

## 同じ名簿で通常時と遅延時の違いを比較する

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

テスト専用です。二重入場は異なるID、再送は同じIDを使います。複数ケースを合成するときはprefixを変えます。

リポジトリ直下で `npm ci`、`npm test`、`npm run example` の順に実行すると基本例と応用例を確認できます。
