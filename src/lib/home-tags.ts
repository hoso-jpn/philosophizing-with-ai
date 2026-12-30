/**
 * トップページ「キーワード集」に出すタグの選定。
 *
 * タグの役目は記事どうしをつなぐことなので、1 記事にしか付いていないタグと、
 * シリーズ名と同じ内容のタグ（"AIと哲学" に対する "AI哲学"）は出さない。
 * 絞るのはトップの表示だけで、記事のタグもタグごとのページもそのまま残る。
 */

import { getSeriesName, type SeriesSourcePost } from './series.ts';

export type HomeTag = { tag: string; count: number };

const MIN_POSTS = 2;

/** 2 記事以上に付いたタグを、記事数の多い順に返す。同数なら初出順。 */
export function getHomeTags(
  posts: readonly (SeriesSourcePost & { tags: readonly string[] })[],
): HomeTag[] {
  const counts = new Map<string, number>();
  const seriesTags = new Set<string>();

  for (const post of posts) {
    const series = getSeriesName(post);
    if (series) seriesTags.add(series.replace(/^AIと/, 'AI'));
    for (const tag of new Set(post.tags)) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }

  return [...counts]
    .filter(([tag, count]) => count >= MIN_POSTS && !seriesTags.has(tag))
    .map(([tag, count]) => ({ tag, count }))
    .sort((left, right) => right.count - left.count);
}
