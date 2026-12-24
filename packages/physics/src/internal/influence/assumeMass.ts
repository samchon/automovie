import type { IAutoMovieRigSolid } from "@automovie/interface";

import { measureSolids } from "./measureSolids";

/** Density of water, kg/m³. It stands for a thing of which nobody stated what it weighs. */
const WATER: number = 1_000;

/**
 * Assume the kilograms of a thing whose mass nobody stated: that of its volume in water, or
 * one kilogram when its solids bound no volume. Both are guesses, and a finding names them.
 */
export function assumeMass(solids: readonly IAutoMovieRigSolid[]): number {
  const volume: number = measureSolids(solids);
  return volume > 0 ? WATER * volume : 1;
}
