# toeic-tango — TOEIC 単語帳 PWA + Android

静的 HTML/CSS/JS + Capacitor v6。GitHub Pages 公開中: https://zetsuf.github.io/toeic-tango/

## 主要ファイル
- `words.js` — 同梱スターター約320語（`STARTER_VERSION` で既存ユーザーへ差分マージ）
- `listening.js` — Part2/3/4 リスニング練習（Web Speech API 読み上げ）
- `manifest` + `sw.js` — PWA

## コマンド
- ローカルプレビュー: `node server.js`（ポート5190。launch.json 名 `toeic-web`）
- デプロイ: `git push` → GitHub Pages 自動反映（公開操作なので実行前に確認）
- APK ビルド: 静的ファイルを `www/` にコピー → `android/` で gradle assembleDebug
  （JDK = Android Studio 同梱 JBR21、SDK = `C:\Users\holid\AppData\Local\Android\Sdk`。appId `jp.zetsuf.toeic`）

## 注意（著作権）
- 金のフレーズの単語リスト・実際のTOEIC問題は同梱禁止。すべて独自作成の語・問題のみ
- `android/`・`www/`・`*.apk` は git 除外済み

## 残課題候補
- リスニング各Part 100問へ拡張、release署名APK
