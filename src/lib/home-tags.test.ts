import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getHomeTags } from './home-tags.ts';

const post = (titlePrefix: string, ...tags: string[]) => ({ title: titlePrefix, titlePrefix, tags });

describe('getHomeTags', () => {
  it('1 記事だけのタグと、シリーズ名と同じタグを出さない', () => {
    const tags = getHomeTags([
      post('AIと哲学01', 'AI哲学', '決定論', '物理主義'),
      post('AIと哲学02', 'AI哲学', '決定論', 'クオリア'),
    ]);

    assert.deepEqual(tags, [{ tag: '決定論', count: 2 }]);
  });

  it('記事数の多い順に並べ、同数なら初出順を保つ', () => {
    const tags = getHomeTags([
      post('AIと哲学01', '労働', '尊厳', '植物育種'),
      post('AIと哲学02', '植物育種', '労働', '尊厳'),
      post('AIと統計学01', '植物育種'),
    ]);

    assert.deepEqual(
      tags.map(({ tag }) => tag),
      ['植物育種', '労働', '尊厳'],
    );
  });

  it('「AI」で始まっても、シリーズ名と違うタグは残す', () => {
    const tags = getHomeTags([post('AIと哲学01', 'AIの意識'), post('AIと生物学01', 'AIの意識')]);

    assert.deepEqual(tags, [{ tag: 'AIの意識', count: 2 }]);
  });

  it('同じ記事にタグが重複していても、1 記事として数える', () => {
    assert.deepEqual(getHomeTags([post('AIと哲学01', '尊厳', '尊厳')]), []);
  });
});
