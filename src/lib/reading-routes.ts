/**
 * トップページ「初めての方へ」に出す読書ルートの選定。
 *
 * ここが持つのは **編集上の判断だけ**、つまり「どの記事を、どのルートの何番目に、
 * どんな短い見出しで置くか」に限る。URL とシリーズの連番は `getPosts()` が返す
 * Notion のスナップショットを正とする。
 *
 * 公開記事一覧に無い slug は **リンクを作らない**。下書きへ戻した記事・削除した記事への
 * リンクを静かに生成すると、ビルドは成功したまま本番に 404 が出る。代わりに診断を返し、
 * 呼び出し側がビルドログへ出す。どのルートにも入っていない公開記事も診断に載せるので、
 * 新しい記事を公開したときに入れ忘れに気づける。
 */

import { getSeriesName, getSeriesNumber, type SeriesSourcePost } from './series.ts';
import { articlePath } from './site-urls.ts';

/** ルートに置く記事 1 件ぶんの編集判断。 */
export type ReadingRouteStep = {
  /** Notion の Slug プロパティ。公開記事一覧と完全一致で突き合わせる */
  slug: string;
  /** 一覧に出す短い見出し。シリーズ名と連番は書かない（公開記事側から付ける） */
  label: string;
};

export type ReadingRouteDefinition = {
  name: string;
  /** ルートが扱う問い。アクセス数の裏付けが無いので「人気」などとは書かない */
  summary: string;
  steps: readonly ReadingRouteStep[];
};

/** 表示するルート。**配列の順序がそのまま表示順・読む順**になる。1 記事は 1 ルートだけに置く。 */
export const READING_ROUTES: readonly ReadingRouteDefinition[] = [
  {
    name: '自由意志と責任',
    summary: 'すべてに原因があるなら、責任や生き方はどう考えればよいのか。',
    steps: [
      { slug: 'determinism-free-will-ai', label: '決定論を選ぶ理由' },
      { slug: 'living-by-curiosity', label: '責任、尊厳、好奇心' },
      { slug: 'life-death-choice-responsibility-dialogue', label: '生と死の選択をめぐる対話' },
    ],
  },
  {
    name: '意識と「私」',
    summary: '他人やAIに意識はあるのか。何が続いていれば、同じ「私」なのか。',
    steps: [
      { slug: 'ai-hard-problem-functionalism', label: '他人に意識はあるのか' },
      { slug: 'scent-of-rain', label: 'AIと雨の匂い' },
      { slug: 'unnecessary-words', label: '言葉の向こうの誰か' },
      { slug: 'eternal-return-and-identity', label: '完全なコピーは「私」か' },
      { slug: 'death-consciousness-continuity', label: '死とは何か' },
    ],
  },
  {
    name: '測ることと選ぶこと',
    summary: '数字は何を教え、何を決めてくれないのか。植物育種の経験から考える。',
    steps: [
      { slug: 'ai-stats-data-bias-philosophy', label: 'データは真実を語るか' },
      { slug: 'deterministic-value-meaning', label: '何を最大化するのか' },
      { slug: 'allrounder-or-master-gxe-selection', label: '環境で変わる品種の順位' },
      { slug: 'resilience-vs-ultimate-efficiency', label: '「役に立たない」を捨ててよいか' },
      { slug: 'redefining-responsibility-meritocracy-and-ethics', label: '集団の統計で個人を測ること' },
    ],
  },
  {
    name: 'AIと社会の目的',
    summary: '仕事、政治、超知能。目的を決めるのは誰なのか。',
    steps: [
      { slug: 'capitalism-duty-and-freedom', label: '組織の目的と私の目的' },
      { slug: 'ai-work-and-human-value', label: 'AIと仕事' },
      { slug: 'ai-direct-democracy-unowned-power', label: 'AIと直接民主主義' },
      { slug: 'ai-alignment-human-purposes', label: '超知能と人間の目的' },
    ],
  },
  {
    name: '生命とAI',
    summary: '生き物の仕組みとAIは、どこまで似ていて、どこから違うのか。',
    steps: [
      { slug: 'functionalism-of-intelligence', label: '生命とAIの知性の共通点' },
      { slug: 'apoptosis-regularization', label: '細胞死と正則化' },
      { slug: 'beyond-multimodal-ai', label: 'センサーを持つAIと計算の「痛み」' },
    ],
  },
  {
    name: '手元のPCで動かすAI',
    summary: '自宅のPCで測った速さと質。最後は「効率とは何か」という問いへ。',
    steps: [
      { slug: 'rtx-5090-qwen38-flash-next-freetoken', label: '125B級のモデルをGPU一枚で動かす' },
      { slug: 'rtx-5090-freetoken-vs-strata-qwen38-flash-next', label: '2つの推論エンジンの比較' },
      { slug: 'japanese-asr-five-models-rtx-5090', label: '日本語の文字起こし5モデルの比較' },
      { slug: 'intelligence-efficiency-ai-vs-brain', label: '知性はワットで測れるのか' },
    ],
  },
];

/** ルートの解決に必要な、公開記事側の最小限の形。 */
export type ReadingRouteSource = SeriesSourcePost & { slug: string };

export type ReadingRouteLink = {
  slug: string;
  /** 内部リンク。既存の URL ヘルパーが作る相対パス（D-13） */
  href: string;
  /** 例: "哲学01：決定論を選ぶ理由"。シリーズに属さない記事は見出しだけ */
  text: string;
};

export type ReadingRoute = { name: string; summary: string; links: ReadingRouteLink[] };

export type ReadingRoutesResolution = {
  /** 1 記事以上を解決できたルート。順序は定義のとおり */
  routes: ReadingRoute[];
  /** ビルドログへ出す診断。空なら、全ルートと全公開記事が過不足なく対応している */
  warnings: string[];
};

/** 「AIと哲学」の連番 1 → "哲学01"。シリーズか連番が無ければ null。 */
function shortSeriesLabel(post: SeriesSourcePost): string | null {
  const name = getSeriesName(post);
  const number = getSeriesNumber(post);
  if (!name || number === null) return null;
  return `${name.replace(/^AIと/, '')}${String(number).padStart(2, '0')}`;
}

/**
 * ルートの定義を、公開記事のスナップショットへ突き合わせる。
 *
 * 解決できなかった slug は落としたうえで診断に載せる。例外にしないのは、ルートは
 * 読む順の提案であって公開の前提条件ではないため。
 */
export function resolveReadingRoutes(
  posts: readonly ReadingRouteSource[],
  definitions: readonly ReadingRouteDefinition[] = READING_ROUTES,
): ReadingRoutesResolution {
  const bySlug = new Map<string, ReadingRouteSource>();
  for (const post of posts) if (!bySlug.has(post.slug)) bySlug.set(post.slug, post);

  const routes: ReadingRoute[] = [];
  const warnings: string[] = [];
  const seen = new Set<string>();

  for (const definition of definitions) {
    const links: ReadingRouteLink[] = [];

    for (const step of definition.steps) {
      if (seen.has(step.slug)) {
        warnings.push(
          `[routes] ${step.slug}: 同じ記事が 2 回指定されています。最初の 1 件だけを表示します。`,
        );
        continue;
      }
      seen.add(step.slug);

      const post = bySlug.get(step.slug);
      if (!post) {
        warnings.push(
          `[routes] ${step.slug}: 公開記事一覧に見つからないため、「${definition.name}」から外しました。` +
            'Notion で Published を外した・Slug を変えた場合は src/lib/reading-routes.ts も更新してください。',
        );
        continue;
      }

      const series = shortSeriesLabel(post);
      links.push({
        slug: post.slug,
        href: articlePath(post.slug),
        text: series ? `${series}：${step.label}` : step.label,
      });
    }

    if (links.length > 0) routes.push({ name: definition.name, summary: definition.summary, links });
  }

  for (const slug of bySlug.keys()) {
    if (seen.has(slug)) continue;
    warnings.push(
      `[routes] ${slug}: どの読書ルートにも入っていません。入れる場合は src/lib/reading-routes.ts に足してください。`,
    );
  }

  return { routes, warnings };
}
