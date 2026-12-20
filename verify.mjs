import { readFileSync, existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const source = readFileSync(new URL('../lib/games.ts', import.meta.url), 'utf8');
const expected = [
  'grand-slam-badminton-3d','cricket-super-over-3d','ice-curling-masters-3d','boxing-ring-knockout-3d','clay-skeet-shoot-3d','formula-drag-strip-3d','jet-ski-wave-sprint-3d','horseshoe-pitch-pro-3d','cornhole-bean-toss-3d','paper-plane-glider-3d','demolition-derby-bowl-3d','jousting-knight-duel-3d','shuffleboard-lounge-3d','skate-halfpipe-trick-3d','crane-claw-grab-3d',
  'rhythm-beat-clash','sushi-conveyor-grab','timber-chop-sprint','stack-tower-duel','fishing-hook-frenzy','frog-pond-hop','flap-tunnel-race','knife-spin-wheel','bubble-pop-versus','fruit-slice-showdown','traffic-cross-sprint','pizza-chef-rush',
  'catapult-castle-wreck','rooftop-paintball-duel','pirate-ship-broadside','grapple-hook-climb','snowball-fight-arena','mech-laser-duel','balloon-tether-joust','trampoline-dunk-clash','minecart-track-switch','ufo-abduction-race',
  'dominoes-chain-duel','chinese-checkers-star','nine-mens-morris-mill','backgammon-dice-race','hex-bridge-connect','gomoku-five-in-row','high-low-card-war',
  'sudoku-speed-duel','word-chain-blitz','pattern-lock-recall','hex-minesweeper-duel','pipe-circuit-race','anagrams-typing-clash'
];
const slugs = [...source.matchAll(/slug:'([^']+)'/g)].map((match) => match[1]);
const ids = [...source.matchAll(/\bid:(\d+)/g)].map((match) => Number(match[1]));
const missing = expected.filter((slug) => !slugs.includes(slug));
const duplicateSlugs = slugs.filter((slug, i) => slugs.indexOf(slug) !== i);
const duplicateIds = ids.filter((id, i) => ids.indexOf(id) !== i);
const required = ['next.config.ts','app/page.tsx','app/games/[slug]/page.tsx','components/GameLauncher.tsx','components/CanvasGame.tsx','components/ThreeGame.tsx','public/robots.txt','public/sitemap.xml','public/.nojekyll','public/CNAME','.github/workflows/deploy.yml','README.md'];
const missingFiles = required.filter((file) => !existsSync(new URL(`../${file}`, import.meta.url)));
if (slugs.length !== 50 || ids.length !== 50 || missing.length || duplicateSlugs.length || duplicateIds.length || missingFiles.length) {
  console.error({ slugCount: slugs.length, idCount: ids.length, missing, duplicateSlugs, duplicateIds, missingFiles });
  process.exit(1);
}
console.log(`Verified ${slugs.length} unique game slugs and IDs, plus ${required.length} required project files.`);
