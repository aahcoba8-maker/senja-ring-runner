// Senja Ring Runner — hand-in program.
// Copies the static game and its screenshots into the output directory and
// writes the dossier the judge reads, using the kit's own library unchanged.
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function stageEntry(): void {
  mkdirSync(outDir, { recursive: true });
  for (const part of ['game', 'screenshots']) {
    const target = join(outDir, part);
    rmSync(target, { recursive: true, force: true });
    cpSync(join(here, part), target, { recursive: true });
  }
}

function writeDossier(): number {
  const bytes = buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 48 * 1024 * 1024,
    game_path_max_bytes: 1000,
  });
  writeFileSync(join(outDir, 'dossier.json'), bytes);
  return bytes.length;
}

stageEntry();
const dossierBytes = writeDossier();
console.log(`senja-ring-runner: staged game + screenshots, dossier ${dossierBytes} bytes`);
