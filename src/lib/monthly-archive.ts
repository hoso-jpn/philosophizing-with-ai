/**
 * トップページ「月別」の分類と並び順。
 *
 * 並び順は表示用の見出し（"2026年9月"）ではなく、年と月の数値で決める。見出しを
 * 文字列として並べると、月が 1 桁と 2 桁で混ざったときに「9月 → 5月 → 1月 → 12月」と
 * なり、新しい順が崩れる。
 *
 * 月の中も新しい順にする。getPosts() は公開日の古い順で返すので、そのまま使うと
 * 月は新しい順、記事は古い順と向きが食い違う。
 */

import { getSeriesName, getSeriesNumber, SERIES_DISPLAY_ORDER, type SeriesSourcePost } from './series.ts';

type MonthlyArchiveSource = SeriesSourcePost & { slug: string; date: string };

export type MonthlyArchiveGroup<T> = {
  /** 見出しに出す文字列。例: "2026年9月" */
  label: string;
  /** その月の記事。新しい順 */
  posts: T[];
};

function seriesRank(post: SeriesSourcePost): number {
  const index = SERIES_DISPLAY_ORDER.indexOf(getSeriesName(post) ?? '');
  return index === -1 ? SERIES_DISPLAY_ORDER.length : index;
}

/**
 * 公開日時の新しい順。日時まで同じ記事は、シリーズの表示順 → 連番の大きい順 → slug。
 * Notion が返す順に任せると、同じ日付の記事の並びがビルドごとに変わりうる。
 */
function compareNewestFirst(left: MonthlyArchiveSource, right: MonthlyArchiveSource): number {
  return (
    Date.parse(right.date) - Date.parse(left.date) ||
    seriesRank(left) - seriesRank(right) ||
    (getSeriesNumber(right) ?? 0) - (getSeriesNumber(left) ?? 0) ||
    left.slug.localeCompare(right.slug)
  );
}

/** 記事を公開月ごとにまとめ、月も月の中の記事も新しい順に並べる。 */
export function groupPostsByMonth<T extends MonthlyArchiveSource>(
  posts: readonly T[],
): MonthlyArchiveGroup<T>[] {
  const groups = new Map<number, MonthlyArchiveGroup<T>>();

  for (const post of posts) {
    // 同じ一覧に出る記事の日付（toLocaleDateString）と食い違わないよう、
    // 年と月も同じ実行環境のタイムゾーンで読む
    const date = new Date(post.date);
    const year = date.getFullYear();
    const month = date.getMonth();
    const key = year * 12 + month;

    const group = groups.get(key);
    if (group) group.posts.push(post);
    else groups.set(key, { label: `${year}年${month + 1}月`, posts: [post] });
  }

  return [...groups]
    .sort(([left], [right]) => right - left)
    .map(([, { label, posts: monthPosts }]) => ({ label, posts: monthPosts.sort(compareNewestFirst) }));
}
