// Play every example of the motion gallery once and write what a browser needs
// to draw it into `public/baked/motions/`, which git ignores.
//
//   pnpm run motions [<id>...]
//
// A visitor's browser only draws the prepared poses. `build:export` runs this
// before `next build` copies `public/`. Multiple examples bake concurrently
// across bounded worker processes. Name examples to prepare only those.
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { MOTIONS, type MotionId } from "../src/showcase/catalog/MOTIONS";
import { RECIPES } from "../src/showcase/catalog/RECIPES";
import { prepareMotion } from "../src/showcase/runtime/prepareMotion";
import { reportSiteFailure } from "../src/smoke/siteFailure";
import { exportMotion } from "./exportMotion";

/** Longest-first scheduling order to balance multi-worker wall time. */
const SCHEDULE_ORDER: readonly MotionId[] = [
  "walk",
  "jump",
  "box-step",
  "salute",
  "crouch",
  "bow",
  "cheer",
  "scarf-turn",
  "shrug",
];

/** Default worker cap to keep runner memory well within CI limits. */
const MAX_WORKERS: number = 4;

async function main(): Promise<void> {
  const only: readonly string[] = process.argv.slice(2);
  for (const id of only)
    if (!MOTIONS.some((motion): boolean => motion.id === id))
      throw new Error(`No example is called ${id}`);

  const targets: MotionId[] = MOTIONS.filter(
    ({ id }): boolean => only.length === 0 || only.includes(id),
  ).map(({ id }): MotionId => id);

  const concurrency: number = readConcurrency(targets.length);
  const canSpawn: boolean =
    concurrency > 1 &&
    fs.existsSync(path.join(process.cwd(), "scripts", "source.ts"));

  if (!canSpawn) {
    for (const id of targets) await bakeOne(id);
    return;
  }

  const ordered: MotionId[] = [...targets].sort((a: MotionId, b: MotionId): number => {
    const rankA: number = SCHEDULE_ORDER.indexOf(a);
    const rankB: number = SCHEDULE_ORDER.indexOf(b);
    return (rankA === -1 ? SCHEDULE_ORDER.length : rankA) -
      (rankB === -1 ? SCHEDULE_ORDER.length : rankB);
  });
  await runParallel(ordered, concurrency);
}

async function bakeOne(id: MotionId): Promise<void> {
  try {
    const started: number = Date.now();
    await exportMotion(id, prepareMotion(id, await RECIPES[id]()), started);
  } catch (error) {
    reportSiteFailure({ type: "motion", id });
    throw error;
  }
}

function readConcurrency(targetCount: number): number {
  const raw: string | undefined = process.env.WEBSITE_MOTIONS_CONCURRENCY;
  const parsed: number = raw !== undefined ? Number.parseInt(raw, 10) : NaN;
  const requested: number =
    parsed >= 1 ? parsed : Math.min(MAX_WORKERS, Math.max(1, os.availableParallelism()));
  return Math.max(1, Math.min(targetCount, requested));
}

async function runParallel(ids: readonly MotionId[], concurrency: number): Promise<void> {
  let cursor: number = 0;
  let firstError: Error | null = null;
  async function worker(): Promise<void> {
    for (;;) {
      if (firstError !== null) return;
      const index: number = cursor;
      cursor += 1;
      if (index >= ids.length) return;
      const id: MotionId = ids[index]!;
      try {
        await spawnMotionWorker(id);
      } catch (error: unknown) {
        if (firstError === null)
          firstError = error instanceof Error ? error : new Error(String(error));
      }
    }
  }
  const workers: Promise<void>[] = [];
  for (let i: number = 0; i < concurrency; i += 1) workers.push(worker());
  await Promise.all(workers);
  if (firstError !== null) throw firstError;
}

function spawnMotionWorker(id: MotionId): Promise<void> {
  return new Promise<void>((resolve, reject): void => {
    const child = spawn(
      process.execPath,
      [
        "--disable-warning=MODULE_TYPELESS_PACKAGE_JSON",
        "scripts/source.ts",
        "scripts/motions.ts",
        id,
      ],
      { cwd: process.cwd(), stdio: "inherit" },
    );
    child.on("error", reject);
    child.on("exit", (code: number | null, signal: NodeJS.Signals | null): void => {
      if (code === 0) resolve();
      else
        reject(
          new Error(
            `Motion worker for ${id} exited with ${code !== null ? `code ${code}` : `signal ${signal}`}`,
          ),
        );
    });
  });
}

main().catch((error: unknown): void => {
  console.error(error);
  process.exitCode = 1;
});
