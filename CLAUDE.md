# fridge-stock — 冷蔵庫在庫管理 PWA

静的 HTML/CSS/JS。localStorage + Firebase Firestore 同期。GitHub Pages 公開中: https://zetsuf.github.io/fridge-stock/

## 主要ファイル
- `sync.js` / `firebase-config.js` — Firestore 同期（プロジェクト `reizoko-b25f8`、`households/{共有コード}` に state 全体を保存・onSnapshot 反映）
- `recipes.js` — 内蔵レシピ35品（API不要。追加は1項目足すだけ）
- `manifest` + `sw.js` — PWA（オフライン対応）

## コマンド
- ローカルプレビュー: `node server.js`（ポート5188。launch.json 名 `fridge-web`）
- デプロイ: `git push` → GitHub Pages 自動反映（公開操作なので実行前に確認）

## 注意
- 公開リポジトリのため API キーを置かない（レシピAPI方式を不採用にした経緯あり）
- 同期は共有コード（8文字以上）を知っていれば読み書き可。セキュリティ強化（Googleログイン化）は保留中
- APK化（Capacitor）は保留中。実施時は toeic-tango の手順を流用
