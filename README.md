# 流星観測アプリ(流星シミュレーター)

流星群観測で、等級や速度の基準を観測者どうしで揃えるためのWebアプリです。

公開ページ: https://true-nosuke.github.io/meteor_simulator/

## できること(現在)

- 流星シミュレーター:等級・継続時間・経路の長さ・向き・色を指定して流星を流す
- 等級つきの背景の星:流星と同じ計算で描くので、同じ等級の星と流星が同じ明るさに見える
- 等級の目安一覧:−2〜6等の点を並べて表示
- 画面の明るさ校正:実際の星2つと見比べて、画面のγを求める

記録画面は準備中です。仕様は [docs/simulator-spec.md](docs/simulator-spec.md) を参照してください。

## ファイル構成

```
index.html              画面(記録・シミュレーター・校正)
app.js                  メニューと画面の切り替え
core/magnitude.js       等級と画面の明るさの変換(記録機能と共通)
core/store.js           校正値の保存
simulator/simulator.js  流星シミュレーター
simulator/calibration.js 画面の明るさ校正
sw.js                   オフライン対応
```

## 手元で動かす

ES Modules を使っているので、ファイルを直接開くのではなく、簡単なサーバーで開きます。

```
python3 -m http.server 8000
```

ブラウザで http://localhost:8000 を開きます。
