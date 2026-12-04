// STARFALL SURVEY — the hand-in program (Node 22, standard library only).
// It gathers this repository's game/ and screenshots/ into the output
// directory (or $MAKEFUN_OUTPUT_DIR outside the grader) and writes
// /output/dossier.json with the vendored make.fun library, so the gate can
// check the entry and the judge can read it. Run it locally first to see
// any refusal:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The two grader runs must write the same bytes. This program copies files
// in readdir order and lets buildDossier sort its output, so it is
// deterministic: run it twice into two directories and diff them to check.
// The entrypoint keeps no state of its own; every refusal is reported by
// buildDossier itself.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const entryName = 'starfall-survey';

// The grader's /output is a mount point that starts empty and cannot be
// removed, renamed or chmodded by this program (rmSync('/output') fails
// with EACCES and exits 1) — so clear nothing, just write inside it.
mkdirSync(outDir, { recursive: true });
cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

const dossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, dossierCaps));
  console.log(`${entryName}: dossier written to ${join(outDir, 'dossier.json')}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`${entryName}: buildDossier refused this entry: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
