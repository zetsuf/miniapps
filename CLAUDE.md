# miniapps — ミニアプリ集約リポジトリ

fridge-stock / toeic-tango / shukan / chomiryo を1つのリポジトリにまとめ、GitHub Pages (https://zetsuf.github.io/miniapps/) で公開している。各アプリはサブディレクトリで完結する独立した静的アプリ（相互依存なし）。

## 経緯
- 2026-07-05: 元々 fridge-stock リポジトリに誤って同居していた shukan を分離し、fridge-stock・toeic-tango と合わせてこのリポジトリに統合。旧単体リポジトリ（zetsuf/fridge-stock, zetsuf/toeic-tango）の GitHub Pages は停止済み。以後の開発・デプロイはこのリポジトリで行う

## 各アプリの詳細
- `fridge-stock/CLAUDE.md` — 冷蔵庫在庫管理（Firebase Firestore 同期）
- `toeic-tango/CLAUDE.md` — TOEIC単語帳
- `shukan/README.md` — 週案ツール
- `chomiryo/README.md` — 調味料チェック（fridge-stock の軽量代替。Firestore 同期）

## コマンド
- ローカルプレビュー: 各アプリディレクトリ内で `node server.js`（ポート番号は各アプリの launch.json 参照）
- デプロイ: `git push` → GitHub Pages 自動反映（公開操作なので実行前に確認）

## 注意
- 公開リポジトリのため API キー・個人情報を置かない
- toeic-tango の `android/`・`www/`・`*.apk` は .gitignore で除外済み
- アプリを追加する際は `git subtree add --prefix=<name> <remote> <branch>` で履歴を保った状態で取り込む
