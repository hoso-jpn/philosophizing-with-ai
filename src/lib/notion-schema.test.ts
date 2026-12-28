import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { marked } from 'marked';

import {
  NotionSchemaError,
  codeSpan,
  markdown,
  parsePost,
  type ParseWarning,
} from './notion-schema.ts';

const rt = (text: string) => ({ rich_text: text ? [{ plain_text: text }] : [] });

function page(overrides: Record<string, unknown> = {}, id = 'page-1') {
  return {
    id,
    properties: {
      '名前': { title: [{ plain_text: 'AIと実装01' }] },
      Title: rt('RTX 5090 で動かす'),
      Slug: rt('rtx-5090'),
      Date: { date: { start: '2026-09-03' } },
      Published: { checkbox: true },
      Content: rt('<!-- wp:paragraph --><p>本文</p>'),
      Tags: rt('LLM、GPU MoE'),
      Description: rt('概要です'),
      HeroImage: { files: [{ file: { url: 'https://example.com/a.png' } }] },
      ...overrides,
    },
  };
}

describe('parsePost: 正常系', () => {
  it('Notion のページを Post に正規化する', () => {
    const post = parsePost(page());
    assert.equal(post.id, 'page-1');
    assert.equal(post.title, 'AIと実装01；RTX 5090 で動かす');
    assert.equal(post.titlePrefix, 'AIと実装01');
    assert.equal(post.titleBody, 'RTX 5090 で動かす');
    assert.equal(post.slug, 'rtx-5090');
    assert.equal(post.date, '2026-09-03');
    assert.equal(post.description, '概要です');
    assert.equal(post.heroImage, 'https://example.com/a.png');
    assert.equal(post.published, true);
  });

  it('タグを既存と同じ区切り（読点・カンマ・空白）で分割する', () => {
    assert.deepEqual(parsePost(page()).tags, ['LLM', 'GPU', 'MoE']);
  });

  it('multi_select 形式の Tags も受け付ける', () => {
    const post = parsePost(page({ Tags: { multi_select: [{ name: 'LLM' }, { name: 'GPU' }] } }));
    assert.deepEqual(post.tags, ['LLM', 'GPU']);
  });

  it('「名前」だけ・Title だけでもタイトルを組み立てる', () => {
    assert.equal(parsePost(page({ Title: rt('') })).title, 'AIと実装01');
    assert.equal(parsePost(page({ '名前': { title: [] } })).title, 'RTX 5090 で動かす');
  });

  it('外部URLのアイキャッチも読める', () => {
    const post = parsePost(page({ HeroImage: { files: [{ external: { url: 'https://x/y.png' } }] } }));
    assert.equal(post.heroImage, 'https://x/y.png');
  });

  it('rich_text が 25 断片以上でも本文として受け付ける', () => {
    const many = { rich_text: Array.from({ length: 30 }, (_, i) => ({ plain_text: `断片${i}` })) };
    const post = parsePost(page({ Content: many }));
    assert.match(post.legacyContent, /断片0/);
    assert.match(post.legacyContent, /断片29/);
  });
});

describe('parsePost: 必須が欠けたら例外（静かに空文字にしない）', () => {
  const cases: [string, Record<string, unknown>][] = [
    ['プロパティ名が変わって Title が消えた', { Title: undefined }],
    ['プロパティ名が変わって Slug が消えた', { Slug: undefined }],
    ['Slug が空', { Slug: rt('') }],
    ['Date が未設定', { Date: { date: null } }],
    ['名前と Title の両方が空', { '名前': { title: [] }, Title: rt('') }],
    ['本文が空', { Content: rt('') }],
    ['Published の型が違う', { Published: { checkbox: 'true' } }],
  ];

  for (const [label, override] of cases) {
    it(label, () => {
      assert.throws(() => parsePost(page(override)), NotionSchemaError);
    });
  }

  it('エラーメッセージにページ ID と原因が入る', () => {
    assert.throws(
      () => parsePost(page({ Slug: undefined }, 'page-xyz')),
      (e: Error) => e.message.includes('page-xyz') && e.message.includes('Slug'),
    );
  });
});

describe('parsePost: 任意項目は警告に留める', () => {
  it('Description が空でも失敗せず警告を積む', () => {
    const warnings: ParseWarning[] = [];
    const post = parsePost(page({ Description: rt('') }), warnings);
    assert.equal(post.description, '');
    assert.deepEqual(warnings, [{ slug: 'rtx-5090', message: 'Description が空です' }]);
  });

  it('Description プロパティ自体が無くても失敗しない', () => {
    const warnings: ParseWarning[] = [];
    assert.equal(parsePost(page({ Description: undefined }), warnings).description, '');
    assert.equal(warnings.length, 1);
  });

  it('Tags が空なら警告する', () => {
    const warnings: ParseWarning[] = [];
    assert.deepEqual(parsePost(page({ Tags: rt('') }), warnings).tags, []);
    assert.ok(warnings.some((w) => w.message.includes('Tags')));
  });

  it('HeroImage が無くても失敗しない', () => {
    const post = parsePost(page({ HeroImage: undefined }));
    assert.equal(post.heroImage, null);
  });

  it('スキーマが知らないプロパティが増えても壊れない', () => {
    // Notion 側で列を足しても（Phase 4 の Format など）ビルドは通る。
    // 逆に列を消しても、必須でなければ通る（Status 列の削除がこれに当たる）。
    const post = parsePost(page({ 未知の列: rt('なにか') }));
    assert.equal(post.slug, 'rtx-5090');
  });
});

describe('parsePost: Content の必須性は本文 source によって変わる', () => {
  /** 本文をページ本文へ移した記事だけ true を返す判定 */
  const migrated = (slug: string) => slug === 'rtx-5090';

  it('legacy 記事は Content が必須（プロパティごと消えたら例外）', () => {
    assert.throws(() => parsePost(page({ Content: undefined })), NotionSchemaError);
  });

  it('legacy 記事は Content が空でも例外（従来どおり）', () => {
    assert.throws(() => parsePost(page({ Content: rt('') })), NotionSchemaError);
    assert.throws(() => parsePost(page({ Content: rt('   ') })), NotionSchemaError);
  });

  it('page-body 記事は Content が無くても parse できる', () => {
    const post = parsePost(page({ Content: undefined }), [], migrated);
    assert.equal(post.slug, 'rtx-5090');
    assert.equal(post.legacyContent, '');
    assert.equal(post.title, 'AIと実装01；RTX 5090 で動かす');
  });

  it('page-body 記事は Content が空でも parse できる', () => {
    assert.equal(parsePost(page({ Content: rt('') }), [], migrated).legacyContent, '');
  });

  it('page-body 記事でも Content が残っていればそのまま読む（fallback 用）', () => {
    assert.equal(parsePost(page(), [], migrated).legacyContent, '<!-- wp:paragraph --><p>本文</p>');
  });

  it('allowlist に無い slug は移行対象外として扱う', () => {
    const other = page({ Slug: rt('other-post'), Content: rt('') });
    assert.throws(() => parsePost(other, [], migrated), NotionSchemaError);
  });

  it('Content プロパティが無い場合のエラー文は allowlist を案内する', () => {
    assert.throws(
      () => parsePost(page({ Content: undefined })),
      (e: Error) => e.message.includes('migration-allowlist'),
    );
  });

  it('既定の判定でも canary 以外は legacy 扱い', () => {
    assert.throws(() => parsePost(page({ Content: rt('') })), NotionSchemaError);
  });
});

const ann = (overrides: Record<string, boolean> = {}) => ({
  bold: false, italic: false, strikethrough: false, underline: false, code: false,
  color: 'default', ...overrides,
});
const frag = (plain_text: string, annotations?: unknown, href?: string | null) =>
  ({ plain_text, annotations, href }) as never;

describe('markdown: Notion の装飾を marked へ渡せる形に戻す', () => {
  it('装飾も href も無いフラグメントは 1 バイトも変えない', () => {
    // 既存の Gutenberg HTML 記事はすべてこの形。文字列が変わると本文が壊れる
    const gutenberg = '<!-- wp:paragraph -->\n<p>本文です。</p>\n<!-- /wp:paragraph -->';
    assert.equal(markdown([frag(gutenberg)]), gutenberg);
    assert.equal(markdown([frag('a * b _c_ [d](e) `f` ~g~')]), 'a * b _c_ [d](e) `f` ~g~');
  });

  it('装飾を HTML タグで復元する', () => {
    assert.equal(markdown([frag('x', ann({ bold: true }))]), '<strong>x</strong>');
    assert.equal(markdown([frag('x', ann({ italic: true }))]), '<em>x</em>');
    assert.equal(markdown([frag('x', ann({ strikethrough: true }))]), '<del>x</del>');
    assert.equal(markdown([frag('x', ann({ underline: true }))]), '<u>x</u>');
  });

  it('全角約物の直前で強調が閉じられる（Markdown の flanking 規則を回避する）', () => {
    // `行動を**veto（阻止）**する` は CommonMark では閉じられず、リテラルの ** が表示される。
    // 実データで 4 箇所発生していた
    const md = markdown([frag('行動を'), frag('veto（阻止）', ann({ bold: true })), frag('する')]);
    assert.equal(md, '行動を<strong>veto（阻止）</strong>する');
    assert.doesNotMatch(md, /\*\*/);
  });

  it('インラインコードは Markdown のまま残す（HTML にすると中身が再解釈される）', () => {
    assert.equal(markdown([frag('x', ann({ code: true }))]), '`x`');
  });

  it('コード内のバッククォートで壊れない', () => {
    assert.equal(markdown([frag('foo`bar', ann({ code: true }))]), '``foo`bar``');
    assert.equal(markdown([frag('`x`', ann({ code: true }))]), '`` `x` ``');
    assert.equal(markdown([frag('a``b', ann({ code: true }))]), '```a``b```');
  });

  it('リンクは HTML にする（ラベルの ] や URL の ) / 空白で壊れないため）', () => {
    assert.equal(
      markdown([frag('a]b', ann(), 'https://example.com')]),
      '<a href="https://example.com">a]b</a>',
    );
    assert.equal(
      markdown([frag('L', ann(), 'https://example.com/a(b) c')]),
      '<a href="https://example.com/a(b) c">L</a>',
    );
    assert.equal(markdown([frag('L', ann(), '/posts/example')]), '<a href="/posts/example">L</a>');
  });

  it('href が null / 空文字ならリンクにしない', () => {
    assert.equal(markdown([frag('L', ann(), null)]), 'L');
    assert.equal(markdown([frag('L', ann(), '')]), 'L');
  });

  it('Notion がファイル名に自動で付けたリンク（http://prereg.md など）は外す', () => {
    // .md や .py をドメインとみなして Notion が付ける。AIと実装02 で 6 箇所あった
    assert.equal(markdown([frag('prereg.md', ann(), 'http://prereg.md')]), 'prereg.md');
    assert.equal(markdown([frag('bench.py', ann(), 'https://bench.py')]), 'bench.py');
    // 前後の文字列とつながったまま元に戻る
    const md = markdown([frag('<code>bench/llm_engine_'), frag('bench.py', ann(), 'http://bench.py'), frag('</code>')]);
    assert.equal(md, '<code>bench/llm_engine_bench.py</code>');
  });

  it('末尾にスラッシュが付いた自動リンク（http://prereg.md/ など）も外す', () => {
    // 2026-12 に公開版の AIと実装02 で、6 箇所ともこの形で残っていた
    assert.equal(markdown([frag('prereg.md', ann(), 'http://prereg.md/')]), 'prereg.md');
    const md = markdown([frag('<code>docs/'), frag('plan.md', ann(), 'http://plan.md/'), frag('</code>')]);
    assert.equal(md, '<code>docs/plan.md</code>');
  });

  it('自動リンクを外しても、ほかの装飾は残す', () => {
    assert.equal(markdown([frag('plan.md', ann({ bold: true }), 'http://plan.md')]), '<strong>plan.md</strong>');
  });

  it('ラベルと URL が違うリンクは残す', () => {
    assert.equal(
      markdown([frag('prereg.md', ann(), 'https://github.com/x/prereg.md')]),
      '<a href="https://github.com/x/prereg.md">prereg.md</a>',
    );
    assert.equal(
      markdown([frag('example.com', ann(), 'http://example.com/path')]),
      '<a href="http://example.com/path">example.com</a>',
    );
    // ラベル自体が URL のリンクは、書き手が見せたい URL なので残す
    assert.equal(
      markdown([frag('https://example.com/', ann(), 'https://example.com/')]),
      '<a href="https://example.com/">https://example.com/</a>',
    );
  });

  it('装飾フラグメントの HTML 特殊文字をエスケープする', () => {
    assert.equal(markdown([frag('a<b>&c', ann({ bold: true }))]), '<strong>a&lt;b&gt;&amp;c</strong>');
    assert.equal(markdown([frag('L', ann(), 'https://e.com/?a="x"')]).includes('&quot;'), true);
  });

  it('複数の装飾を決まった順序で入れ子にする', () => {
    assert.equal(markdown([frag('x', ann({ bold: true, italic: true }))]), '<em><strong>x</strong></em>');
    assert.equal(
      markdown([frag('x', ann({ code: true }), 'https://example.com')]),
      '<a href="https://example.com">`x`</a>',
    );
    assert.equal(
      markdown([frag('x', ann({ bold: true }), '/posts/example')]),
      '<a href="/posts/example"><strong>x</strong></a>',
    );
  });

  it('装飾あり・なしが混在しても順序と文字列を保つ', () => {
    assert.equal(
      markdown([frag('前'), frag('太', ann({ bold: true })), frag('後')]),
      '前<strong>太</strong>後',
    );
  });
});

describe('markdown: 本文に書かれた HTML の属性値を壊さない', () => {
  it('<a href="…"> の URL に Notion が付けたリンクは外す', () => {
    // AIと生物学01・03 の参考文献。<a href="<a href="…">…</a>"> になっていた
    const url = 'https://www.example.com/paper.pdf?utm_content=buffer79b4';
    const md = markdown([
      frag('<p>（<a href="'),
      frag(url, ann(), url),
      frag('">Dropoutの基本論文</a>）</p>'),
    ]);
    assert.equal(md, `<p>（<a href="${url}">Dropoutの基本論文</a>）</p>`);
  });

  it('Notion が href を正規化していても、属性値の中では元の文字列を使う', () => {
    const md = markdown([
      frag("<a class='x' href='"),
      frag('https://example.com', ann(), 'https://example.com/'),
      frag("'>L</a>"),
    ]);
    assert.equal(md, "<a class='x' href='https://example.com'>L</a>");
  });

  it('タグの外にあるリンクは、直前にタグがあっても残す', () => {
    const url = 'https://example.com';
    assert.equal(
      markdown([frag('<p class="a">'), frag(url, ann(), url), frag('</p>')]),
      `<p class="a"><a href="${url}">${url}</a></p>`,
    );
    assert.equal(markdown([frag('a < b = "'), frag('L', ann(), url)]), `a < b = "<a href="${url}">L</a>`);
  });
});

describe('markdown: コードブロックを復元する', () => {
  const code = ann({ code: true });

  it('言語名で始まる複数行の code 断片は fenced code block に戻す', () => {
    // AIと哲学05・06 の式。1 行に畳まれ、先頭に「text」が表示されていた
    const md = markdown([
      frag('概念的には、\n\n'),
      frag('text\nIPW\n= 正答率\n  / 消費電力\n', code),
      frag('\n\nである。'),
    ]);
    assert.equal(md, '概念的には、\n\n```text\nIPW\n= 正答率\n  / 消費電力\n```\n\nである。');
    const html = String(marked(md));
    assert.match(html, /<pre><code class="language-text">IPW\n= 正答率\n  \/ 消費電力\n<\/code><\/pre>/);
  });

  it('引用の中のコードブロックも戻す', () => {
    const md = markdown([
      frag('> 効率は普通、\n>\n> '),
      frag('text\n> 効率 = 成果 / 資源\n> ', code),
      frag('\n>\n> のように表せる。'),
    ]);
    const html = String(marked(md));
    assert.match(html, /<blockquote>[\s\S]*<pre><code class="language-text">効率 = 成果 \/ 資源\n<\/code><\/pre>[\s\S]*<\/blockquote>/);
    assert.match(html, /<p>のように表せる。<\/p>/);
  });

  it('中にバッククォートの連続があれば、それより長い区切りを使う', () => {
    assert.equal(markdown([frag('md\n```\nx\n```\n', code)]), '````md\n```\nx\n```\n````');
  });

  it('コードブロックと言い切れない形はインラインのまま残す', () => {
    // 1 行だけ・同じ行に本文がある・1 行目が言語名でない・改行で終わらない
    assert.equal(markdown([frag('G×E', code)]), '`G×E`');
    assert.equal(markdown([frag('前'), frag('a\nb\n', code)]), '前`a\nb\n`');
    assert.equal(markdown([frag('a\nb\n', code), frag('後')]), '`a\nb\n`後');
    assert.equal(markdown([frag('x = 1\ny = 2\n', code)]), '`x = 1\ny = 2\n`');
    assert.equal(markdown([frag('a\nb', code)]), '`a\nb`');
  });
});

describe('codeSpan', () => {
  it('中の最長連続バッククォートより 1 本多い区切りを使う', () => {
    assert.equal(codeSpan('x'), '`x`');
    assert.equal(codeSpan('a`b'), '``a`b``');
    assert.equal(codeSpan('a``b'), '```a``b```');
  });

  it('バッククォートで始まる/終わる場合は空白で詰める', () => {
    assert.equal(codeSpan('`x'), '`` `x ``');
    assert.equal(codeSpan('x`'), '`` x` ``');
  });
});
