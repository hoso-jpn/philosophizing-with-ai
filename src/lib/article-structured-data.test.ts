import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { buildBlogPostingJsonLd, serializeJsonLd } from './article-structured-data.ts';
import { AUTHOR_LINKS, AUTHOR_NAME } from './author.ts';

const base = {
  title: 'AIと実装01；ローカルLLMの検証',
  description: '記事の概要',
  url: 'https://blog.florigen.ai/posts/ai-impl-01',
  datePublished: '2026-09-08',
  site: 'https://blog.florigen.ai',
};

describe('BlogPosting JSON-LD', () => {
  it('記事の必須項目と著者を揃える', () => {
    const data = buildBlogPostingJsonLd({ ...base, image: 'https://blog.florigen.ai/hero.png', tags: ['LLM', ' 実装 ', ''] });
    assert.equal(data['@context'], 'https://schema.org');
    assert.equal(data['@type'], 'BlogPosting');
    assert.equal(data.headline, base.title);
    assert.equal(data.description, base.description);
    assert.equal(data.datePublished, '2026-09-08');
    assert.deepEqual(data.mainEntityOfPage, { '@type': 'WebPage', '@id': base.url });
    assert.deepEqual(data.image, ['https://blog.florigen.ai/hero.png']);
    assert.equal(data.keywords, 'LLM, 実装');
    assert.deepEqual(data.author, {
      '@type': 'Person',
      name: AUTHOR_NAME,
      url: 'https://blog.florigen.ai/about',
      sameAs: AUTHOR_LINKS.map((link) => link.url),
    });
  });

  it('画像・タグが無ければそのキーを出さない', () => {
    const data = buildBlogPostingJsonLd({ ...base, image: null, tags: [] });
    assert.equal('image' in data, false);
    assert.equal('keywords' in data, false);
  });

  it('著者リンクは公開プロフィールだけで、連絡先メールを含まない', () => {
    for (const link of AUTHOR_LINKS) {
      assert.match(link.url, /^https:\/\//);
      assert.doesNotMatch(link.url, /mailto:|@/);
    }
  });
});

describe('serializeJsonLd', () => {
  it('script 要素を閉じる文字列を escape し、値は変えない', () => {
    const value = { headline: '</script><script>alert(1)</script> & \u2028' };
    const json = serializeJsonLd(value);
    assert.doesNotMatch(json, /<|>|&|\u2028/);
    assert.deepEqual(JSON.parse(json), value);
  });
});
