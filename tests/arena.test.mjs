import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const canvas = readFileSync(new URL('../components/CanvasGame.tsx', import.meta.url), 'utf8');
const three = readFileSync(new URL('../components/ThreeGame.tsx', import.meta.url), 'utf8');

test('AI receives computer actions while human Player 2 inputs are blocked in both engines', () => {
  assert.match(canvas, /mode === 'ai' && mapped\[0\] === 2/);
  assert.match(canvas, /mode === 'ai' && detail\.player === 2/);
  assert.match(three, /mode==='ai'&&mapped\[0\]===2/);
  assert.match(three, /mode==='ai'&&detail\.player===2/);
  assert.doesNotMatch(three, /const trigger = \(player:1\|2\) => \{\s*if\(mode==='ai' && player===2\) return;/);
});

test('both render engines clamp frame delta and use requestAnimationFrame', () => {
  assert.match(canvas, /Math\.min\(0\.05/);
  assert.match(canvas, /requestAnimationFrame\(render\)/);
  assert.match(three, /Math\.min\(\.05/);
  assert.match(three, /requestAnimationFrame\(animate\)/);
});

test('3D exit cleanup disposes scene objects and loses the WebGL context', () => {
  assert.match(three, /mesh\.geometry\.dispose\(\)/);
  assert.match(three, /mat\.dispose\(\)/);
  assert.match(three, /renderer\.dispose\(\)/);
  assert.match(three, /renderer\.forceContextLoss\(\)/);
});
