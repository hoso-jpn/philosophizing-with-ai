import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { groupPostsByMonth } from './monthly-archive.ts';

const post = (slug: string, date: string) => ({ slug, date });

describe('groupPostsByMonth', () => {
  it('1 桁の月と 2 桁の月が混ざっても、新しい月から並べる', () => {
    const groups = groupPostsByMonth([
      post('a', '2025-12-10'),
      post('b', '2026-01-06'),
      post('c', '2026-05-24'),
      post('d', '2026-09-02'),
      post('e', '2026-10-11'),
      post('f', '2026-11-02'),
      post('g', '2026-12-29'),
    ]);

    assert.deepEqual(
      groups.map((group) => group.label),
      ['2026年12月', '2026年11月', '2026年10月', '2026年9月', '2026年5月', '2026年1月', '2025年12月'],
    );
  });

  it('同じ月の記事は 1 つにまとめ、渡された順を保つ', () => {
    const groups = groupPostsByMonth([
      post('first', '2026-09-02'),
      post('other', '2026-10-11'),
      post('second', '2026-09-18'),
    ]);

    assert.deepEqual(
      groups.map((group) => group.posts.map((p) => p.slug)),
      [['other'], ['first', 'second']],
    );
  });

  it('年が違う同じ月を混ぜない', () => {
    const groups = groupPostsByMonth([post('old', '2025-12-10'), post('new', '2026-12-29')]);

    assert.deepEqual(
      groups.map((group) => group.label),
      ['2026年12月', '2025年12月'],
    );
  });

  it('記事が無ければ空を返す', () => {
    assert.deepEqual(groupPostsByMonth([]), []);
  });
});
