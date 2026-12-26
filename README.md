# Philosophizing with AI

[blog.florigen.ai](https://blog.florigen.ai) のソース。Astro + Notion + Vercel で動く個人ブログです。

設計判断の正本は [`docs/decisions.md`](docs/decisions.md) です。作業再開時は README より先にそちらを確認してください。

| | |
|---|---|
| すること | Notion データベースの `Published=true` の行から、記事・タグ・RSS・sitemap を build 時に静的生成する。Notion webhook を受けて、必要なときだけ Vercel Deploy Hook を起動する |
| 必要なもの | Node.js 22.18.0 以上、Notion API の環境変数（[一覧](docs/notion-webhook.md#署名検証)）。開発用の `.env` は `vercel env pull` で取得する |
| しないこと | 不正な状態を静かに公開しない（必須プロパティの欠落や期限付き画像 URL の残存などはビルドを失敗させる。[条件](docs/content-rules.md#ビルドの不変条件)）。下書きの通常更新ではビルドしない |

## 開発

```sh
npm install
vercel env pull .env --environment=development
npm run dev
```

| コマンド | 内容 |
|---|---|
| `npm run dev` | 開発サーバ |
| `npm run build` | `astro check && astro build` |
| `npm run typecheck` | 型チェック |
| `npm test` | `node:test` |
| `npm run build:fixture` / `npm run test:fixture-output` | Notion の認証情報なしで fixture をビルドし、出力を検査する（CI と同じ） |

`.env*` と `public/notion-static/` は Git 管理外です。

## アーキテクチャ

```text
Notion database / data source
   │  REST API
   ▼
Astro
   ├─ 記事・タグ・RSS・sitemap: build 時に静的生成
   └─ /api/notion-webhook: server route
   ▼
Vercel
```

公開記事は `Published=true` の行だけを取得します。production build では `getPosts()` をメモ化し、1ビルド中の一覧・記事・タグ・RSS・sitemap が同じ Notion スナップショットを見るようにしています。

## 本文に図を入れる

page-body 移行前の記事へ手動で図を入れる場合は、暫定的に `public/images/` へ置いて `/images/<file>` で参照します。
HeroImage と外部本文画像の扱いは [画像](docs/content-rules.md#画像) を見てください。

## ドキュメント

| 文書 | 内容 |
|---|---|
| [`docs/decisions.md`](docs/decisions.md) | 設計判断の正本 |
| [`docs/content-rules.md`](docs/content-rules.md) | Notion データベースのプロパティ、ビルドの不変条件、URL ルール、画像 |
| [`docs/notion-webhook.md`](docs/notion-webhook.md) | webhook のビルド判定、署名検証と環境変数、本番反映後の確認順 |
| [`docs/page-body-migration.md`](docs/page-body-migration.md) | page body への段階移行と内部リンクの保持 |
| [`docs/migrations/`](docs/migrations/) | 記事ごとの移行記録 |
| [`docs/giscus.md`](docs/giscus.md) | 記事コメント欄（giscus） |

## 今後

PR #1 のスコープは Phase 1–3 です。Markdown 本文への一括移行・記事の事実修正・引用形式・文体統一は Phase 5 で行います。

Phase 5 の本文改修対象は `docs/decisions.md` の D-22 を正とします。
