// Gugu Aurora Patrol — make.fun entry program (Node 22, standard library only).
// The game is the static game/ folder beside this file (game/index.html plus
// its CSS/JS, loaded offline by a desktop browser, no network requests).
// This program copies game/ and screenshots/ into the output directory
// (/output in the grader, $MAKEFUN_OUTPUT_DIR elsewhere) and writes
// dossier.json there with the vendored make.fun library, unchanged.
//
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps: text_max_bytes shapes the dossier bytes; the rest refuse
// an entry the scorer would refuse (over 4 screenshots or one over 256 KiB;
// over 993 files in game/, 48 MiB of game files, or a game/ path over
// 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`dossier.json written to ${join(out, 'dossier.json')}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; list the obvious cap breaches
  // (screenshot count/size, game file count/size) so a local run shows
  // everything to fix at once, then exit 1 without a dossier.
  const problems: string[] = [];
  const shotsDir = join(out, 'screenshots');
  const shots = existsSync(shotsDir)
    ? readdirSync(shotsDir).filter((n) => !n.startsWith('.'))
    : [];
  if (shots.length > (caps.screenshots?.max ?? 4)) {
    problems.push(`screenshots/: ${shots.length} files, cap is ${caps.screenshots?.max ?? 4}`);
  }
  for (const name of shots) {
    const size = statSync(join(shotsDir, name)).size;
    if (size > (caps.screenshots?.max_bytes ?? 262144)) {
      problems.push(`screenshots/${name}: ${size} bytes, cap is ${caps.screenshots?.max_bytes ?? 262144}`);
    }
  }
  let gameFiles = 0;
  let gameBytes = 0;
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else { gameFiles += 1; gameBytes += statSync(path).size; }
    }
  };
  walk(join(out, 'game'));
  if (gameFiles > (caps.game_max_files ?? 993)) {
    problems.push(`game/: ${gameFiles} files, cap is ${caps.game_max_files}`);
  }
  if (gameBytes > (caps.game_max_bytes ?? 50331648)) {
    problems.push(`game/: ${gameBytes} bytes, cap is ${caps.game_max_bytes}`);
  }
  console.error('main.ts: no dossier.json written: buildDossier refuses this entry:');
  for (const p of problems) console.error(`  dossier cap: ${p}`);
  console.error(`  dossier: ${err.message}`);
  process.exitCode = 1;
}
