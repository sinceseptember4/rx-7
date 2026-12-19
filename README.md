# エンジニアの気まぐれ。

Node.js 26・npmで動作確認。Docker不要。VS Codeでこのフォルダを開く。

- 初回の依存復元は npm ci
- npm run dev で下書きを含む開発表示。記事検索には次の確認用ビルドを使う
- npm run local で下書き込みの検索確認用サイトを .local-dist に生成し http://localhost:4381/ で起動。更新後は再ビルド。外部公開禁止
- npm run check、npm test で型検査と単体テスト。確認用サイト起動中に npx playwright install chromium と node scripts/smoke.mjs でブラウザテスト
- npm run build で公開用 dist を生成。下書きは除外。公開記事が0件のときは検索インデックスを生成しない
- npm run new:post -- my-post で原稿を作る。src/content/blog/gallery-demo/index.md は画像とスライドの例。初投稿は hello/index.md の公開日を確認して draft を false にする

## 設定

src/config/site.ts でロゴ以外の基本情報・写真・ツール・広告枠・案件を管理。広告と解析は停止中。案件IDは記事の affiliateIds で指定し、末尾にリンクを掲載。運営者紹介は仮文。広告導入前に規約・プライバシー表示を更新する。

## 写真

写真は Unsplash から取得した仮素材。公開前に個別の写真ページや権利を再確認する。ライセンス https://unsplash.com/license

- https://images.unsplash.com/photo-1513407030348-c983a97b98d8
- https://images.unsplash.com/photo-1519608487953-e999c86e7455
- https://images.unsplash.com/photo-1519501025264-65ba15a82390

詳細は docs/DETAILED_DESIGN.md を参照。
# rx-7
