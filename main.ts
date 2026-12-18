// Nine Lanterns: The Trick Ledger, a trick-taking card duel against the
// Keeper. Bid your tricks, follow suit, trump with lanterns, first to 60
// in the ledger. The game itself is the static game/ folder beside this
// file; it runs offline in a desktop browser with mouse and keyboard.
//
// This entry point copies game/ and screenshots/ into the output folder
// (MAKEFUN_OUTPUT_DIR, or /output in the grader) and writes dossier.json
// with the vendored make.fun library under the scorer caps below. Local
// check: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const entryDir = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Scorer caps: dossier text, screenshot count and size, game tree size.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function handIn(): void {
  const gameDir = join(entryDir, 'game');
  if (!existsSync(join(gameDir, 'index.html'))) {
    console.error('main.ts: game/index.html is missing beside main.ts, nothing handed in.');
    process.exitCode = 1;
    return;
  }
  mkdirSync(outputDir, { recursive: true });
  cpSync(gameDir, join(outputDir, 'game'), { recursive: true });
  const shotsDir = join(entryDir, 'screenshots');
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
  if (existsSync(shotsDir)) {
    cpSync(shotsDir, join(outputDir, 'screenshots'), { recursive: true });
  }
  try {
    writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
    console.log('main.ts: dossier.json written to ' + outputDir);
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error(
      'main.ts: dossier refused, no dossier.json written. ' + err.message +
      ' Caps: dossier text ' + caps.text_max_bytes + ' bytes, at most ' +
      caps.screenshots?.max + ' screenshots of ' + caps.screenshots?.max_bytes +
      ' bytes each, game/ at most ' + caps.game_max_files + ' files and ' +
      caps.game_max_bytes + ' bytes, paths at most ' +
      caps.game_path_max_bytes + ' bytes.'
    );
    process.exitCode = 1;
  }
}

handIn();
