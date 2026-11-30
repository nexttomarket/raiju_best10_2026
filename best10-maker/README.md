# マイベスト10メーカー

2026年にアップされた動画から好きな10本を選んで、ランキング画像をつくるWebアプリです。
対象チャンネル: `@user-raiju`

## しくみ

- 画面は `index.html` / `style.css` / `app.js` だけの静的サイト（フレームワークなし）。
- 動画リストとサムネイルは GitHub Actions が1日1回取得して、サイトと一緒に公開します。
  見る人のブラウザからは YouTube API を呼ばないので、速くて、APIキーも外に出ません。
- 画像の生成・保存は、見る人のブラウザの中だけで行います。

## 公開の手順（最初に1回だけ）

1. GitHubで新しいリポジトリをつくり、このフォルダの中身をすべて `main` ブランチにアップロードする
   （`.github` フォルダも忘れずに）。
2. [Google Cloud Console](https://console.cloud.google.com/) でプロジェクトをつくり、
   「YouTube Data API v3」を有効にして、APIキーを発行する。
3. リポジトリの **Settings → Secrets and variables → Actions → New repository secret** で、
   名前 `YT_API_KEY`、値に発行したAPIキーを入れて保存する。
4. **Settings → Pages → Build and deployment → Source** を **GitHub Actions** にする。
5. **Actions** タブで「動画リスト更新と公開」を開き、**Run workflow** を押す。
   数分で `https://<ユーザー名>.github.io/<リポジトリ名>/` に公開されます。

以降は毎日 日本時間4:00に自動で動画リストが更新されます。

## 変えたくなったら

- チャンネル・年・ショート動画の除外: `scripts/fetch-videos.mjs` の先頭の3行。
- Xに付けるハッシュタグ: `app.js` の先頭の `HASHTAG`。
- 色やフォント: `style.css` の先頭の `:root`。

## 知っておくこと

- リポジトリに60日間なにも変更がないと、GitHubが毎日の自動更新を止めます。
  Actionsタブから再開できます。
- 同梱の `data/videos.json` はサンプルです。公開時に本物のデータで上書きされます。
- 公開前に、YouTube API サービス利用規約とサムネイルの扱いを確認してください。
