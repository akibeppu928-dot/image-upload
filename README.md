# 画像アップロード(サンプル)

画像をドラッグ&ドロップで送ると、Supabase Storage に保存して、サムネ一覧に表示する小さな Web アプリです。Next.js(App Router)+ Tailwind CSS + Supabase Storage。

- 公開デモ: https://image-upload-five-silk.vercel.app
- 誰でも画像を載せられる公開サンプルです。個人の写真は入れないでください。
- 一覧には、そのブラウザで自分が載せた画像だけが出ます(他の人が載せた画像は見えません)。

## できること
- ドラッグ&ドロップ、または「ファイルを選ぶ」で 1 枚ずつアップロード
- 送信中のプレビュー、成功時に一覧の先頭へ即時追加(新しい順に 24 枚)
- 一覧は「自分が載せた画像だけ」。載せた画像の名前をそのブラウザ(localStorage)に覚えておき、一覧 API はその名前に当てはまる画像だけを返す(名前は推測できないランダム値)
- エラーは日本語で表示(画面の通知は `aria-live`)

## 受け付ける画像の条件(サーバー側で検査)
- 形式は jpg・png・webp だけ
- 5MB 未満(ちょうど 5MB も不可)
- 拡張子と MIME タイプが一致していること
- ファイルの先頭バイトが、その形式のものであること(拡張子だけ png にした別ファイルは弾く)
- 保存先は、推測できないランダムな名前に付け替える(元のファイル名は使わない)
- 保存枚数の上限は 100 枚
- 保存先(バケット)の側でも、5MB・jpg/png/webp に制限している

## 作り
- `lib/validate.mjs`: 検査(サイズ・拡張子・MIME・先頭バイト)。`tests/validate.test.mjs` で 7 件のテスト
- `app/api/upload/route.ts`: 受け取って検査し、Supabase Storage に保存
- `app/api/images/route.ts`: 一覧を返す(ブラウザが送ってきた自分の画像名だけ)
- `app/components-uploader.tsx`: 画面(ドロップ枠・プレビュー・一覧)
- `supabase/setup.sql`: 保存先(バケット `uploads`)を作る SQL

Supabase の `service_role`(秘密)鍵は、サーバー側のコードだけで使います。ブラウザには出しません(`NEXT_PUBLIC_` を付けない)。

## 動かし方
1. Supabase でプロジェクトを作り、SQL Editor で `supabase/setup.sql` を実行する
2. `.env.example` を `.env.local` にコピーして、Project URL と secret(service_role)鍵を書く
3. `npm install` のあと `npm run dev` を実行し、http://localhost:3000 を開く

```bash
npm test        # 検査のテスト
npm run lint
npm run build
```

## 確認したこと
- テスト 7 件、lint、型チェック、ビルドが通る(GitHub Actions でも実行)
- API を実際に呼んで確認: 正常な PNG は保存できて公開 URL で取得できる/中身が別物のファイル(拡張子だけ png)・5MB 超・gif は弾く
- 画面幅 320・360・375・390・430・1280px で、横はみ出しなし・言葉の途中での折れなしを、ヘッドレス Chrome で確認
- 公開版を Lighthouse で測定(2026-12-17): モバイルはパフォーマンス91・アクセシビリティ100・ベストプラクティス100・SEO100、デスクトップは全項目100
- 公開版を PC の Chrome で開き、画像を1枚アップロードして、一覧に追加されることを確認
- スマホ実機で公開デモを開いて確認(2026-12-17、本人の確認)

## 既知の注意
- `npm audit` で、Next.js が内部で使う PostCSS の指摘が 2 件出ます。直すには Next 16 への破壊的な更新が必要です。このアプリは利用者が書いた CSS を処理しないため影響は小さいと判断し、そのままにしています。
- 認証はありません。荒らし対策として、枚数の上限・サイズと形式の制限を入れています。公開デモの画像は、課題の確認後にまとめて削除します。
