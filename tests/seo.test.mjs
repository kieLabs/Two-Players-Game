import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const source = readFileSync(new URL('../lib/games.ts', import.meta.url), 'utf8');
const titles = [...source.matchAll(/title:'([^']+)'/g)].map((m) => m[1]);
test('generated SEO description formula remains in the target character range', () => {
  const lengths = titles.map((title) => { const base = `Play ${title} free online at Gamerkie Present. Challenge a friend or face Smart AI on mobile and desktop. Play instantly in your browser.`; return (base.length < 145 ? `${base} Start now.` : base).length; });
  assert.equal(lengths.length, 50);
  assert.ok(lengths.every((length) => length >= 145 && length <= 155), `Description lengths: ${lengths.join(', ')}`);
});

test('sitemap contains all fifty game pages on the play domain', () => {
  const sitemap = readFileSync(new URL('../public/sitemap.xml', import.meta.url), 'utf8');
  const urls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
  const gameUrls = urls.filter((url) => url.includes('/games/'));
  assert.equal(gameUrls.length, 50);
  assert.equal(new Set(gameUrls).size, 50);
  assert.ok(gameUrls.every((url) => url.startsWith('https://play.gamerkie.com/games/')));
  assert.ok(urls.includes('https://gamerkie.com/'));
});

test('each game has pre-rendered detail routes with VideoGame and FAQPage schemas', () => {
  const page = readFileSync(new URL('../app/games/[slug]/page.tsx', import.meta.url), 'utf8');
  assert.match(page, /export function generateStaticParams\(\)/);
  assert.match(page, /'@type': 'VideoGame'/);
  assert.match(page, /'@type': 'FAQPage'/);
  assert.match(page, /alternates: \{ canonical:/);
});

test('game arenas are lazy-loaded and mounted only after Play Now', () => {
  const launcher = readFileSync(new URL('../components/GameLauncher.tsx', import.meta.url), 'utf8');
  assert.match(launcher, /dynamic\(\(\) => import\('\.\/CanvasGame'\), \{ ssr: false/);
  assert.match(launcher, /dynamic\(\(\) => import\('\.\/ThreeGame'\), \{ ssr: false/);
  assert.match(launcher, /\{open && <div className="arena-overlay"/);
});

test('static export and GitHub Pages files are configured', () => {
  const config = readFileSync(new URL('../next.config.ts', import.meta.url), 'utf8');
  const workflow = readFileSync(new URL('../.github/workflows/deploy.yml', import.meta.url), 'utf8');
  const sitePath = readFileSync(new URL('../lib/site-path.ts', import.meta.url), 'utf8');
  assert.match(config, /output: 'export'/);
  assert.match(config, /trailingSlash: true/);
  assert.match(config, /basePath: process\.env\.NEXT_PUBLIC_BASE_PATH/);
  assert.ok(workflow.includes('NEXT_PUBLIC_BASE_PATH=/${GITHUB_REPOSITORY#*/}'));
  assert.match(sitePath, /process\.env\.NEXT_PUBLIC_BASE_PATH/);
  assert.match(workflow, /actions\/upload-pages-artifact/);
  assert.match(workflow, /actions\/deploy-pages/);
});
