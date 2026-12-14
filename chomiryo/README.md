# chomiryo — 調味料チェック

調味料の「あり / なし」だけを記録し、家族で共有する買い忘れ防止 PWA。fridge-stock が入力の手間で使われなくなったため、その軽量な代替として作成（2026-12）。

## 使い方
- タイルをタップすると「あり」⇔「なし」が切り替わる。「なし」の品目は上の「買うもの」に並ぶ
- 「買った」で「あり」に戻る。「送る」で買うものリストを LINE などに共有
- 鉛筆ボタンで品目の追加・削除
- 人のアイコン → 「共有をはじめる」→「招待リンクを送る」で、もう1台がリンクを開けば同期される

## 構成
- `app.js` — 画面とローカル保存（localStorage `chomiryo.items`）
- `gate.js` — 合言葉の入力画面（SHA-256 ハッシュと照合。見た目だけの鍵で、ページの中身を読めば外せる。合言葉を変えるときは HASH を差し替え）
- `sync.js` / `firebase-config.js` — Firestore 同期。fridge-stock と同じプロジェクト `reizoko-b25f8`、コレクション `chomiryo-households/{共有コード}`。品目ごとにフィールド更新（`items.<id>`）するので、2台で同時に別の品目を操作しても片方が消えない
- `manifest.webmanifest` / `sw.js` — PWA（オフライン対応）
- `gen-icons.js` — `icon.svg` から PNG アイコンを生成（Playwright 使用）

## コマンド
- ローカルプレビュー: `node server.js`（ポート5191）

## 注意
- 共有コードを知っていれば誰でも読み書きできる（fridge-stock と同じ方式）
