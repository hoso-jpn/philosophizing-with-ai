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

  it('同じ月の記事は 1 つにまとめ、新しい順に並べる', () => {
    const groups = groupPostsByMonth([
      post('first', '2026-09-02'),
      post('other', '2026-10-11'),
      post('second', '2026-09-18'),
    ]);

    assert.deepEqual(
      groups.map((group) => group.posts.map((p) => p.slug)),
      [['other'], ['second', 'first']],
    );
  });

  it('同じ日の記事は、公開時刻の新しい順に並べる', () => {
    const [group] = groupPostsByMonth([
      post('morning', '2025-12-11T03:12:00.000Z'),
      post('evening', '2025-12-11T10:45:00.000Z'),
      post('noon', '2025-12-11T06:11:00.000Z'),
    ]);

    assert.deepEqual(group.posts.map((p) => p.slug), ['evening', 'noon', 'morning']);
  });

  it('日時まで同じ記事は、入力順によらずシリーズ順、連番の大きい順に並べる', () => {
    const posts = [
      { ...post('impl-03', '2026-12-29'), titlePrefix: 'AIと実装03' },
      { ...post('phil-15', '2026-12-29'), titlePrefix: 'AIと哲学15' },
      { ...post('phil-16', '2026-12-29'), titlePrefix: 'AIと哲学16' },
      post('no-series', '2026-12-29'),
    ];
    const expected = ['phil-16', 'phil-15', 'impl-03', 'no-series'];

    for (const input of [posts, [...posts].reverse()]) {
      assert.deepEqual(groupPostsByMonth(input)[0].posts.map((p) => p.slug), expected);
    }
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
