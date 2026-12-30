/**
 * トップページ「月別」の分類と並び順。
 *
 * 並び順は表示用の見出し（"2026年9月"）ではなく、年と月の数値で決める。見出しを
 * 文字列として並べると、月が 1 桁と 2 桁で混ざったときに「9月 → 5月 → 1月 → 12月」と
 * なり、新しい順が崩れる。
 */

export type MonthlyArchiveGroup<T> = {
  /** 見出しに出す文字列。例: "2026年9月" */
  label: string;
  /** その月の記事。順序は渡された一覧のまま */
  posts: T[];
};

/** 記事を公開月ごとにまとめ、新しい月から並べる。 */
export function groupPostsByMonth<T extends { date: string }>(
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

  return [...groups].sort(([left], [right]) => right - left).map(([, group]) => group);
}
