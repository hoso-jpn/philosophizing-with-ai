# 記事データとビルドのルール

Notion データベースのプロパティ、ビルドを失敗させる条件、URL と画像の規則です。（以前は README にあった内容です。）

## Notion データベース

| プロパティ | 型 | 必須 | 用途 |
|---|---|---:|---|
| `名前` | title | ※ | シリーズ接頭辞。例: `AIと哲学12` |
| `Title` | rich_text | ※ | 本タイトル |
| `Slug` | rich_text | ✅ | `/posts/<slug>` |
| `Date` | date | ✅ | 公開日 |
| `Published` | checkbox | ✅ | 公開判定 |
| `Content` | rich_text | ※ | legacy 本文。page-body 移行済み記事では不要 |
| `Tags` | rich_text / multi_select | ✅ | タグ |
| `Description` | rich_text |  | 概要 |
| `HeroImage` | files |  | アイキャッチ |
| `Format` | select / rich_text |  | Phase 4 用。未使用でも壊れない |

※ `名前` と `Title` はどちらか一方が必要です。`Content` は
`src/lib/migration-allowlist.ts` にない記事だけ必須です。

旧 `Status` 列は廃止し、公開判定は `Published` に一本化しています。

## ビルドの不変条件

次の状態は静かに公開せず、ビルドを失敗させます。

- 必須プロパティの欠落・型違い
- `Slug` / `Date` / `Content` が空
- 公開記事が 0 件、または `MIN_EXPECTED_POSTS` を下回る
- 自サイトを指す絶対 URL や `/posts/<Notion UUID>` が残っている
- 外部画像のローカル化に失敗する
- 生成 HTML に期限付き S3 URL / 停止済み旧ドメイン画像が残る

`Description` / `Tags` の欠落は警告に留めます。

`rich_text` の**要素数 25 自体は失敗条件にしません**。Notion の 25 件制限を rich_text 断片数の上限と解釈すると、リンクや装飾で断片が増えた正常な本文を誤って弾くためです。

## URL ルール

内部リンクは相対パスで書きます。

```text
/posts/<slug>
```

次は本文・Astroテンプレートとも禁止です。

- `https://blog.florigen.ai/...`
- `https://philosophizing-with-ai.com/...`
- `https://*.vercel.app/...`
- `/posts/<Notion page UUID>`

規則は `src/lib/content-links.ts` に集約しています。

URL は末尾スラッシュ無しを canonical とします。`trailingSlash: 'never'` を使用し、RSS / sitemap / 内部リンクも揃えます。

## 画像

Notion の files URL は期限付きなので、HeroImage と外部本文画像は build 時に `public/notion-static/` へローカル化します。

実際に外部画像を取得した場合は、署名クエリを除いた取得元をログに残します。

```text
[images] localized: https://example.com/image.png → /notion-static/<hash>.png (slug)
```

page-body 移行前の記事へ手動で図を入れる場合は、暫定的に `public/images/` へ置いて `/images/<file>` で参照します。
