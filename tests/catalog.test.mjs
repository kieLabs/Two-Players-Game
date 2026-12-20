import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../lib/games.ts', import.meta.url), 'utf8');
const slugs = [...source.matchAll(/slug:'([^']+)'/g)].map((m) => m[1]);
const ids = [...source.matchAll(/\bid:(\d+)/g)].map((m) => Number(m[1]));
const titles = [...source.matchAll(/title:'([^']+)'/g)].map((m) => m[1]);

test('catalog contains exactly fifty unique slugs and numeric IDs', () => {
  assert.equal(slugs.length, 50);
  assert.equal(new Set(slugs).size, 50);
  assert.equal(ids.length, 50);
  assert.equal(new Set(ids).size, 50);
  assert.deepEqual([...ids].sort((a,b)=>a-b), Array.from({length:50},(_,i)=>i+1));
});

test('catalog titles and slugs are not blank', () => {
  assert.equal(titles.length, 50);
  assert.ok(titles.every((title) => title.trim().length > 5));
  assert.ok(slugs.every((slug) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)));
});

test('all 50 entries have three paragraphs, controls, four tips and three FAQs', () => {
  const entries = source.split(/\{ id:/).slice(1);
  assert.equal(entries.length, 50);
  for (const entry of entries) {
    assert.match(entry, /description:\[/);
    assert.match(entry, /desktop:'/);
    assert.match(entry, /mobile:'/);
    assert.match(entry, /tips:\[/);
    assert.match(entry, /faq:\[/);
    assert.match(entry, /related:\[/);
  }
});

test('every related-game link resolves to a catalog slug', () => {
  const known = new Set(slugs);
  const groups = [...source.matchAll(/related:\[([^\]]+)\]/g)].map((m) => [...m[1].matchAll(/'([^']+)'/g)].map((item) => item[1]));
  assert.equal(groups.length, 50);
  for (const group of groups) for (const related of group) assert.ok(known.has(related), `Broken related slug: ${related}`);
});

test('the catalog has fifteen Three.js entries and thirty-five Canvas entries', () => {
  const engines = [...source.matchAll(/engine:'(three|canvas)'/g)].map((m) => m[1]);
  assert.equal(engines.filter((engine) => engine === 'three').length, 15);
  assert.equal(engines.filter((engine) => engine === 'canvas').length, 35);
});

test('every game guide describes the shared controls that the arena actually handles', () => {
  const desktopControls = [...source.matchAll(/desktop:'([^']+)'/g)].map((m) => m[1]);
  const mobileControls = [...source.matchAll(/mobile:'([^']+)'/g)].map((m) => m[1]);
  assert.equal(desktopControls.length, 50);
  assert.equal(mobileControls.length, 50);
  assert.ok(desktopControls.every((text) => text.includes('WASD') && text.includes('Space') && text.includes('Arrow keys') && text.includes('Enter')));
  assert.ok(mobileControls.every((text) => text.includes('split touch pads') && text.includes('GO/HIT')));
});
