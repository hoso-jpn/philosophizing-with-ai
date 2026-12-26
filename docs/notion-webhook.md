# Notion webhook

`src/pages/api/notion-webhook.ts` は Notion のイベントを振り分け、必要なときだけ Vercel Deploy Hook を起動します。（以前は README にあった内容です。）

購読対象:

- `page.properties_updated`
- `page.content_updated`
- `page.deleted`
- `page.undeleted`
- `data_source.schema_updated`

## ビルド判定

- 公開記事の更新: build
- 下書きの通常更新: skip
- `Published: true → false`: build
- `page.deleted` / `page.undeleted`: **常に build**
- schema update: build
- comment / lock / unknown event: skip

削除・復元は、イベント後に対象ページを REST API で再取得できることへ依存させません。

`updated_properties` の property ID は Webhook と REST API で percent-encoding 表記が違っても一致するよう正規化して比較します。

## 署名検証

通常イベントは `X-Notion-Signature` を検証してから処理します。

必要な環境変数:

```text
NOTION_API_KEY
NOTION_DATABASE_ID
NOTION_DATA_SOURCE_ID  # 任意。database が単一 source なら自動解決
VERCEL_DEPLOY_HOOK_URL
NOTION_WEBHOOK_VERIFICATION_TOKEN
```

REST API は `Notion-Version: 2026-03-11` を使います。`NOTION_DATA_SOURCE_ID` が未設定なら
`NOTION_DATABASE_ID` から単一 data source を discovery します。複数 source がある場合は
暗黙に先頭を選ばず、`NOTION_DATA_SOURCE_ID` の設定を求めてビルドを止めます。

Webhook subscription の API version は REST header とは別管理です。Notion の Developer
portal で subscription を更新するときも `2026-03-11` を選び、上記イベントを購読してください。

購読作成時の `verification_token` は通常イベントの署名秘密です。Production の `NOTION_WEBHOOK_VERIFICATION_TOKEN` として保存し、**環境変数を含む新しい Production deployment を作成してから購読を有効化**してください。

verification token をソース・PR本文・恒久ログへ貼らないでください。handler も値を redacted
として記録します。購読を新規作成・再作成するときは、Notion の案内どおり incoming request
を一時的な安全な経路で確認し、取得した値を直接 secret store へ保存してください。

## 本番反映後の確認順

1. main の Production deployment が Ready
2. webhook endpoint が verification request を受けられることを確認
3. Notion の購読を作成 / 再認証
4. verification token を Vercel Production env に登録
5. 新しい Production deployment を作成
6. 購読を有効化
7. 下書き保存 → build されない
8. 公開記事編集 → build される
9. 公開→非公開 → build され、記事が消える
10. 削除 / 復元 → build される
