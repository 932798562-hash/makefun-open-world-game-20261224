// Emberfall Vale — entrypoint for the make.fun open-world bounty.
//
// The playable game is the static site in game/: open game/index.html in a
// desktop browser and the whole valley runs offline, no libraries and no
// network. This program is only the hand-in step. It mirrors game/ and
// screenshots/ into the output folder, then asks the vendored make.fun
// library to summarise that folder as dossier.json for the judge.
//
// Try it locally:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError, type DossierCaps } from "./vendor/makefun-game.ts";

const root = fileURLToPath(new URL(".", import.meta.url));
const destination = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// The competition gate's caps: four screenshots of at most 256 KiB each,
// the game folder inside 993 entries / 48 MiB, paths under 1000 bytes.
const gateCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function mirror(folder: string): void {
  const from = join(root, folder);
  if (!existsSync(from)) return;
  cpSync(from, join(destination, folder), { recursive: true });
}

mkdirSync(destination, { recursive: true });
mirror("game");
mirror("screenshots");

try {
  writeFileSync(join(destination, "dossier.json"), buildDossier(destination, gateCaps));
  console.log("Emberfall Vale handed in: game/, screenshots/ and dossier.json are in " + destination);
} catch (err) {
  if (err instanceof DossierError) {
    console.error("dossier refused: " + err.message);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
