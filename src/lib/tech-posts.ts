import { getSeriesName, getSeriesNumber, SERIES_DISPLAY_ORDER, type SeriesSourcePost } from './series.ts';

/**
 * 技術記事一覧（/tech）に載せるシリーズ。
 *
 * 記事に技術記事かどうかの属性は無いので、シリーズ名で判定する。シリーズは
 * Notion の「名前」（例: "AIと実装01"）か Series プロパティから決まる（series.ts）。
 * 対象を広げるときはここへシリーズ名を足す（例: 'AIと統計学'）。
 */
export const TECH_SERIES: readonly string[] = ['AIと実装'];

export type TechPostSource = SeriesSourcePost & { slug: string; date?: string | null };

function seriesRank(name: string, seriesNames: readonly string[]): number {
  const known = SERIES_DISPLAY_ORDER.indexOf(name);
  return known >= 0 ? known : SERIES_DISPLAY_ORDER.length + seriesNames.indexOf(name);
}

/** 対象シリーズの記事だけを、シリーズ順 → 連番 → 公開日の順に並べる。 */
export function getTechPosts<T extends TechPostSource>(
  posts: readonly T[],
  seriesNames: readonly string[] = TECH_SERIES,
): T[] {
  const targets = new Set(seriesNames);
  return posts
    .filter((post) => {
      const name = getSeriesName(post);
      return name !== null && targets.has(name);
    })
    .sort((left, right) => {
      const leftName = getSeriesName(left)!;
      const rightName = getSeriesName(right)!;
      if (leftName !== rightName) return seriesRank(leftName, seriesNames) - seriesRank(rightName, seriesNames);
      const leftNumber = getSeriesNumber(left);
      const rightNumber = getSeriesNumber(right);
      if (leftNumber !== null && rightNumber !== null && leftNumber !== rightNumber) return leftNumber - rightNumber;
      if (leftNumber !== null && rightNumber === null) return -1;
      if (leftNumber === null && rightNumber !== null) return 1;
      const byDate = (left.date ?? '').localeCompare(right.date ?? '');
      return byDate !== 0 ? byDate : left.slug.localeCompare(right.slug);
    });
}
