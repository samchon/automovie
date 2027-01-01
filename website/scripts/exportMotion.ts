import { MOTIONS, type MotionId } from "../src/showcase/catalog/MOTIONS";
import type { IPreparedMotion } from "../src/showcase/runtime/IPreparedMotion";
import type { prepareMotion } from "../src/showcase/runtime/prepareMotion";
import { bake } from "./bake";

/** Validate the prepared example and publish only the browser's playback data. */
export async function exportMotion(
  id: MotionId,
  prepared: ReturnType<typeof prepareMotion>,
  started: number = Date.now(),
): Promise<void> {
  const { value, findings, errors, warnings, checkCounts } = prepared;
  for (const { severity, path: at, reason } of findings)
    console.error(`  ${id}: ${severity} ${at}: ${reason}`);
  if (value === null) throw new Error(`${id} does not play`);
  if (errors > 0) throw new Error(`${id} has ${errors} error findings`);
  const still: number = MOTIONS.find((motion): boolean => motion.id === id)!.still;
  const end: number = value.motion.interval.end;
  if (!(Number.isFinite(still) && still > 0 && still < end))
    throw new Error(`${id} still ${still} s lies outside its ${end} s motion`);
  // The browser only needs unresolved witnesses. Clean answers still count.
  const { passed, failed, unverified } = checkCounts;
  for (const check of value.checks) console.error(`  ${id}: ${check}`);
  if (passed + failed + unverified === 0) throw new Error(`${id} has no motion checks`);
  if (failed > 0) throw new Error(`${id} has ${failed} failed motion checks`);
  const size: number = await bake<IPreparedMotion>("motions", id, value);
  console.log(
    `${id}: ${value.motion.interval.end.toFixed(2)} s of motion, ${size} KiB, ` +
      `${passed} checks passed, ${unverified} unverified, ` +
      `${errors} errors, ${warnings} warnings, prepared in ${((Date.now() - started) / 1000).toFixed(1)} s`,
  );
}
