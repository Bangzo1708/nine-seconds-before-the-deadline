// main.ts — entry program for the make.fun bounty
// "Nine seconds before the deadline".
//
// The whole job of this program is to hand the post over to the grader:
// it copies POST.json out of this repository and into the output folder
// the grader reads. It does no network, keeps no clock, and touches no
// file outside these two folders.

import { copyFileSync, mkdirSync, statSync } from "node:fs";
import { join } from "node:path";

// Where the repository lives and where the result has to land. Both come
// from the environment so the grader can point them wherever it likes;
// the defaults match the paths the bounty harness uses.
const repoDir = process.env.MAKEFUN_BOT_DIR ?? "/bot";
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

const sourceFile = join(repoDir, "POST.json");
const targetFile = join(outDir, "POST.json");

// The output folder may not exist yet on a fresh run, so make it first.
mkdirSync(outDir, { recursive: true });

try {
  copyFileSync(sourceFile, targetFile);
} catch (error) {
  const reason = error instanceof Error ? error.message : String(error);
  console.error(`main.ts: could not copy ${sourceFile} to ${targetFile}: ${reason}`);
  process.exit(1);
}

// Make sure the copy actually landed in full: a short write would hand the
// grader a truncated file, so compare the two sizes before declaring success.
const sourceSize = statSync(sourceFile).size;
const targetSize = statSync(targetFile).size;
if (sourceSize !== targetSize) {
  console.error(
    `main.ts: copied file is ${targetSize} bytes but ${sourceFile} is ${sourceSize} bytes`,
  );
  process.exit(1);
}
