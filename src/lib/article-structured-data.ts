import { AUTHOR_LINKS, AUTHOR_NAME, AUTHOR_PROFILE_PATH } from './author.ts';

export type BlogPostingInput = {
  title: string;
  description: string;
  /** 記事の canonical URL（絶対 URL） */
  url: string;
  /** ISO 8601 の日付または日時 */
  datePublished: string;
  /** 絶対 URL。無ければ出さない */
  image?: string | null;
  tags?: readonly string[];
  /** サイトの origin（author.url の解決に使う） */
  site: string | URL;
};

/**
 * 記事ページの JSON-LD（schema.org BlogPosting）。
 *
 * Google の記事向け構造化データで推奨される headline / image / datePublished /
 * author（name と url）を揃える。値は記事の props とサイト定数だけから作り、
 * 外部から受け取った HTML は混ぜない。
 */
export function buildBlogPostingJsonLd(input: BlogPostingInput): Record<string, unknown> {
  const data: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: input.title,
    description: input.description,
    url: input.url,
    mainEntityOfPage: { '@type': 'WebPage', '@id': input.url },
    datePublished: input.datePublished,
    inLanguage: 'ja',
    author: {
      '@type': 'Person',
      name: AUTHOR_NAME,
      url: new URL(AUTHOR_PROFILE_PATH, input.site).toString(),
      sameAs: AUTHOR_LINKS.map((link) => link.url),
    },
  };
  if (input.image) data.image = [input.image];
  const tags = (input.tags ?? []).map((tag) => tag.trim()).filter((tag) => tag !== '');
  if (tags.length > 0) data.keywords = tags.join(', ');
  return data;
}

/**
 * `<script type="application/ld+json">` の中身として安全な JSON 文字列にする。
 *
 * **JSON.stringify は `<` を escape しない。** タイトルや概要に `</script>` が
 * 含まれると、そこで script 要素が閉じて残りが HTML として解釈される。
 * `<` `>` `&` と、JavaScript の文字列で改行扱いになる U+2028 / U+2029 を
 * `\uXXXX` へ置き換える。JSON としての値は変わらない。
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}
