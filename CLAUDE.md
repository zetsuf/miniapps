# fridge-stock — 冷蔵庫在庫管理 PWA

静的 HTML/CSS/JS。localStorage + Firebase Firestore 同期。

**公開場所が変わりました**: 2026-07-05、zetsuf/miniapps リポジトリへ統合。公開URLは https://zetsuf.github.io/miniapps/fridge-stock/ 。このリポジトリ（zetsuf/fridge-stock 単体）の GitHub Pages は停止済み。今後の開発・デプロイは dev\miniapps\fridge-stock で行う。

## 主要ファイル
- `sync.js` / `firebase-config.js` — Firestore 同期（プロジェクト `reizoko-b25f8`、`households/{共有コード}` に state 全体を保存・onSnapshot 反映）
- `recipes.js` — 内蔵レシピ35品（API不要。追加は1項目足すだけ）
- `manifest` + `sw.js` — PWA（オフライン対応）

## コマンド
- ローカルプレビュー: `node server.js`（ポート5188。launch.json 名 `fridge-web`）
- デプロイは dev\miniapps 側で実施（このリポジトリへの push は Pages に反映されない）

## 注意
- 公開リポジトリのため API キーを置かない（レシピAPI方式を不採用にした経緯あり）
- 同期は共有コード（8文字以上）を知っていれば読み書き可。セキュリティ強化（Googleログイン化）は保留中
- APK化（Capacitor）は保留中。実施時は toeic-tango の手順を流用
