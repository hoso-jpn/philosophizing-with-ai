import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getTechPosts, TECH_SERIES } from './tech-posts.ts';

const post = (slug: string, titlePrefix: string, date = '2026-01-01', series: string | null = null) => ({
  slug,
  title: `${titlePrefix}；本文`,
  titlePrefix,
  series,
  date,
});

describe('getTechPosts', () => {
  it('既定では「AIと実装」シリーズだけを連番順に並べる', () => {
    assert.deepEqual(TECH_SERIES, ['AIと実装']);
    const posts = [
      post('impl-02', 'AIと実装02', '2026-01-01'),
      post('phil-01', 'AIと哲学01'),
      post('impl-01', 'AIと実装01', '2026-03-01'),
      post('plain', ''),
      post('impl-10', 'AIと実装10'),
    ];
    assert.deepEqual(getTechPosts(posts).map((p) => p.slug), ['impl-01', 'impl-02', 'impl-10']);
  });

  it('明示的な Series プロパティも判定に使う', () => {
    const posts = [post('explicit', '技術メモ', '2026-02-01', 'AIと実装'), post('impl-01', 'AIと実装01')];
    assert.deepEqual(getTechPosts(posts).map((p) => p.slug), ['impl-01', 'explicit']);
  });

  it('対象シリーズを広げると、既知シリーズの表示順でまとめる', () => {
    const posts = [post('impl-01', 'AIと実装01'), post('stat-02', 'AIと統計学02'), post('stat-01', 'AIと統計学01')];
    assert.deepEqual(
      getTechPosts(posts, ['AIと実装', 'AIと統計学']).map((p) => p.slug),
      ['stat-01', 'stat-02', 'impl-01'],
    );
  });

  it('対象の記事が無ければ空配列', () => {
    assert.deepEqual(getTechPosts([post('phil-01', 'AIと哲学01')]), []);
  });
});
