// Play every example of the motion gallery once and write what a browser needs
// to draw it into `public/baked/motions/`, which git ignores.
//
//   pnpm run motions [<id>...]
//
// A visitor's browser only draws the prepared poses. `build:export` runs this
// before `next build` copies `public/`. Name examples to prepare only those.
import type { IPreparedMotion } from "../src/showcase/runtime/IPreparedMotion";
import { MOTIONS, type MotionId } from "../src/showcase/catalog/MOTIONS";
import { RECIPES } from "../src/showcase/catalog/RECIPES";
import { prepareMotion } from "../src/showcase/runtime/prepareMotion";
import { reportSiteFailure } from "../src/smoke/siteFailure";
import { bake } from "./bake";

async function main(): Promise<void> {
  const only: readonly string[] = process.argv.slice(2);
  for (const id of only)
    if (!MOTIONS.some((motion): boolean => motion.id === id)) throw new Error(`No example is called ${id}`);
  for (const { id } of MOTIONS) {
    if (only.length !== 0 && !only.includes(id)) continue;
    try {
      await build(id);
    } catch (error) {
      reportSiteFailure({ type: "motion", id });
      throw error;
    }
  }
}

async function build(id: MotionId): Promise<void> {
  const started: number = Date.now();
  const { value, findings, errors, warnings } = prepareMotion(id, await RECIPES[id]());
  for (const { severity, path: at, reason } of findings)
    console.error(`  ${id}: ${severity} ${at}: ${reason}`);
  if (value === null) throw new Error(`${id} does not play`);
  if (errors > 0) throw new Error(`${id} has ${errors} error findings`);
  const still: number = MOTIONS.find((motion): boolean => motion.id === id)!.still;
  const end: number = value.motion.interval.end;
  if (!(Number.isFinite(still) && still > 0 && still < end))
    throw new Error(`${id} still ${still} s lies outside its ${end} s motion`);
  if (value.checks.length === 0) throw new Error(`${id} has no motion checks`);
  for (const check of value.checks) console.error(`  ${id}: ${check}`);
  const size: number = await bake<IPreparedMotion>("motions", id, value);
  console.log(
    `${id}: ${value.motion.interval.end.toFixed(2)} s of motion, ${size} KiB, ` +
      `${errors} errors, ${warnings} warnings, prepared in ${((Date.now() - started) / 1000).toFixed(1)} s`,
  );
}

main().catch((error: unknown): void => {
  console.error(error);
  process.exitCode = 1;
});
