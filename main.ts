// Emberwing — Volcano Flight: make.fun entry packager.
// Copies game/ and screenshots/ into the output directory and writes
// dossier.json with the official vendored buildDossier helper.
// Run: node main.ts   (output: $MAKEFUN_OUTPUT_DIR or ./out)
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError, type DossierCaps } from "./vendor/makefun-game.ts";

const root = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR
  ? join(process.env.MAKEFUN_OUTPUT_DIR)
  : join(root, "out");

// Competition caps for best-flight-game-20261220-1200.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

function copyEntryTree(): void {
  for (const name of ["game", "screenshots"]) {
    const src = join(root, name);
    if (!existsSync(src)) {
      console.error(`main.ts: missing ${name}/ next to main.ts`);
      process.exit(1);
    }
    const dest = join(out, name);
    rmSync(dest, { recursive: true, force: true });
    cpSync(src, dest, { recursive: true });
  }
}

function main(): void {
  mkdirSync(out, { recursive: true });
  copyEntryTree();
  let dossier: Uint8Array;
  try {
    dossier = buildDossier(out, caps);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: dossier refused: ${err.message}`);
    } else {
      console.error(`main.ts: dossier failed: ${String(err)}`);
    }
    process.exit(1);
  }
  const dossierPath = join(out, "dossier.json");
  writeFileSync(dossierPath, dossier);
  const shots = readdirSync(join(out, "screenshots")).filter((n) => !n.startsWith(".")).sort();
  for (const name of shots) {
    const bytes = statSync(join(out, "screenshots", name)).size;
    console.log(`screenshot ${name}: ${bytes} bytes`);
    if (bytes > (caps.screenshots?.max_bytes ?? Infinity)) {
      console.error(`main.ts: screenshot ${name} exceeds ${caps.screenshots?.max_bytes} bytes`);
      process.exit(1);
    }
  }
  const gameBytes = statSync(join(out, "game", "index.html")).size;
  console.log(`Emberwing dossier written: ${dossierPath} (${dossier.length} bytes)`);
  console.log(`game/index.html: ${gameBytes} bytes; caps ok (text ${caps.text_max_bytes}, ` +
    `screenshots max ${caps.screenshots?.max} x ${caps.screenshots?.max_bytes} bytes)`);
}

main();
