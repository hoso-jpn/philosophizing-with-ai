import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  READING_ROUTES,
  resolveReadingRoutes,
  type ReadingRouteDefinition,
  type ReadingRouteSource,
} from './reading-routes.ts';

const post = (slug: string, titlePrefix: string): ReadingRouteSource => ({
  slug,
  titlePrefix,
  title: `${titlePrefix}；記事`,
});

const published = [
  post('philosophy-01', 'AIと哲学01'),
  post('philosophy-12', 'AIと哲学12'),
  post('implementation-01', 'AIと実装01'),
];

const route = (name: string, ...slugs: string[]): ReadingRouteDefinition => ({
  name,
  summary: `${name}の紹介文`,
  steps: slugs.map((slug) => ({ slug, label: `${slug}の見出し` })),
});

describe('resolveReadingRoutes', () => {
  it('ルートも記事も、定義の順のまま返す（公開日順に並べ替えない）', () => {
    const { routes, warnings } = resolveReadingRoutes(published, [
      route('後半', 'implementation-01'),
      route('前半', 'philosophy-12', 'philosophy-01'),
    ]);

    assert.deepEqual(
      routes.map((r) => [r.name, r.links.map((link) => link.slug)]),
      [['後半', ['implementation-01']], ['前半', ['philosophy-12', 'philosophy-01']]],
    );
    assert.deepEqual(warnings, []);
  });

  it('連番は公開記事側から付け、リンクは相対パスで作る（D-13）', () => {
    const { routes } = resolveReadingRoutes(published, [route('哲学', 'philosophy-01')]);

    assert.deepEqual(routes[0].links[0], {
      slug: 'philosophy-01',
      href: '/posts/philosophy-01',
      text: '哲学01：philosophy-01の見出し',
    });
  });

  it('シリーズに属さない記事は、見出しだけで出す', () => {
    const { routes } = resolveReadingRoutes(
      [{ slug: 'standalone', title: '連番のない単発記事', titlePrefix: '' }],
      [route('単発', 'standalone')],
    );

    assert.equal(routes[0].links[0].text, 'standaloneの見出し');
  });

  it('公開記事一覧に無い slug はリンクにせず、どの記事かが分かる警告を出す', () => {
    const { routes, warnings } = resolveReadingRoutes(published, [
      route('全部', 'philosophy-01', 'unpublished-draft', 'philosophy-12', 'implementation-01'),
    ]);

    assert.deepEqual(
      routes[0].links.map((link) => link.slug),
      ['philosophy-01', 'philosophy-12', 'implementation-01'],
    );
    assert.equal(warnings.length, 1);
    assert.match(warnings[0], /unpublished-draft/);
  });

  it('同じ記事が 2 回指定されていたら、最初の 1 件だけを出す', () => {
    const { routes, warnings } = resolveReadingRoutes(published, [
      route('前半', 'philosophy-01', 'philosophy-12'),
      route('後半', 'philosophy-01', 'implementation-01'),
    ]);

    assert.deepEqual(
      routes.map((r) => r.links.length),
      [2, 1],
    );
    assert.equal(warnings.length, 1);
    assert.match(warnings[0], /philosophy-01/);
  });

  it('どのルートにも入っていない公開記事を警告にする', () => {
    const { warnings } = resolveReadingRoutes(published, [route('哲学', 'philosophy-01', 'philosophy-12')]);

    assert.equal(warnings.length, 1);
    assert.match(warnings[0], /implementation-01/);
  });

  it('1 記事も解決できないルートは出さず、例外にもしない', () => {
    const { routes, warnings } = resolveReadingRoutes([], [route('空', 'gone-1', 'gone-2')]);

    assert.deepEqual(routes, []);
    assert.equal(warnings.length, 2);
  });
});

describe('READING_ROUTES', () => {
  const steps = READING_ROUTES.flatMap((definition) => definition.steps);

  it('同じ記事を 2 か所に置かない', () => {
    assert.equal(new Set(steps.map((step) => step.slug)).size, steps.length);
  });

  it('名前・紹介文・見出しが空でない', () => {
    for (const { name, summary, steps: routeSteps } of READING_ROUTES) {
      assert.notEqual(name.trim(), '');
      assert.notEqual(summary.trim(), '');
      assert.ok(routeSteps.length > 0, `${name} に記事がありません`);
    }
    for (const { slug, label } of steps) assert.notEqual(label.trim(), '', slug);
  });

  it('アクセス数の裏付けが無い表現を使わない', () => {
    for (const text of [...READING_ROUTES.map((r) => r.summary), ...steps.map((step) => step.label)]) {
      assert.doesNotMatch(text, /人気|よく読まれ|話題の|ランキング|バズ/);
    }
  });

  it('見出しにシリーズ名と連番を二重に書かない', () => {
    for (const { label } of steps) assert.doesNotMatch(label, /(哲学|統計学|生物学|実装)\d/);
  });
});
