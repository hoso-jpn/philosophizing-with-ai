/**
 * 記事末尾の著者欄と構造化データ（JSON-LD）で使う筆者情報。
 *
 * 紹介文は About ページ（src/pages/about.astro）の「筆者について」と同じ文言。
 * 片方だけ書き換えると食い違うので、変えるときは両方を見ること。
 * リンクはすでに公開しているプロフィールだけを置く（連絡先メールは置かない）。
 */
export type AuthorLink = { label: string; url: string };

export const AUTHOR_NAME = 'Hoso';

export const AUTHOR_BIO =
  '農業研究者として北海道で6年間、植物育種、農業機械、スマート農業などの研究に従事した後、現在はAIエンジニアとしてAIシステムの実装に取り組んでいます。';

export const AUTHOR_LINKS: readonly AuthorLink[] = [
  { label: 'GitHub', url: 'https://github.com/hoso-jpn' },
  { label: 'researchmap', url: 'https://researchmap.jp/hosokawa-yusuke' },
  { label: 'LAPRAS', url: 'https://lapras.com/public/CEV7BBV' },
];

/** 著者欄の「詳しく見る」と JSON-LD の author.url が指すサイト内のページ。 */
export const AUTHOR_PROFILE_PATH = '/about';
