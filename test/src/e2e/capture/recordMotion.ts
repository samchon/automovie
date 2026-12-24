import type { IAutoMovieStagedMotion } from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";

/** Readings per second. No key of a staging has to lie on one. */
const RATE: number = 24;

/**
 * Everything that a player gives of a motion, reading by reading, as plain lists and records.
 *
 * Every field is taken by whatever name it has, so one that is added is recorded without an edit.
 */
export function recordMotion(motion: IAutoMovieStagedMotion): readonly unknown[] {
  const prepared = AutoMovieKinematicsMotionPlaying.prepare({ motion });
  if (!prepared.success) throw new Error(JSON.stringify(prepared.errors));
  const { start, end } = motion.interval;
  return Array.from({ length: Math.ceil((end - start) * RATE) + 1 }, (_, index): unknown =>
    plain(prepared.value.read({ second: Math.min(end, start + index / RATE), rates: true })));
}

/** The same numbers without typed arrays, which a page cannot hand over. */
function plain(value: unknown): unknown {
  if (typeof value !== "object" || value === null) return value;
  if (ArrayBuffer.isView(value)) return Array.from(value as Float64Array);
  if (Array.isArray(value)) return value.map(plain);
  return Object.fromEntries(Object.entries(value).map(([key, member]) => [key, plain(member)]));
}
