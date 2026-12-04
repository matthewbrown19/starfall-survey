import * as fs from 'node:fs/promises';
import { resolve } from 'node:path';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const destination = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');
const competitionLimits: DossierCaps = {
  text_max_bytes: 160 * 1024,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000
};

async function handIn() {
  await fs.mkdir(destination, { recursive: true });
  for (const folder of ['game', 'screenshots']) {
    const source = new URL(`./${folder}/`, import.meta.url);
    await fs.cp(source, resolve(destination, folder), { recursive: true });
  }
  const bytes = buildDossier(destination, competitionLimits);
  await fs.writeFile(resolve(destination, 'dossier.json'), bytes);
}

try {
  await handIn();
} catch (failure) {
  if (!(failure instanceof DossierError)) throw failure;
  process.stderr.write(`Starfall Survey hand-in refused: ${failure.message}\n`);
  process.exitCode = 1;
}
