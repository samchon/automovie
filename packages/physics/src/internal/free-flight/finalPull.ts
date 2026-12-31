import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IFlightCase } from "./IFlightCase";
import { readEvenWeight } from "./readEvenWeight";

/** Constant acceleration after all scheduled changes, or null without a proof. */
export function finalPull(
  { outside, gravity, mass }: Pick<IFlightCase, "outside" | "gravity" | "mass">,
  from: number,
): IAutoMovieVector3 | null {
  if (!outside) return gravity;
  if ((outside.jumps[outside.jumps.length - 1] ?? -Infinity) > from) return null;
  if (outside.freeFrom !== undefined && from >= outside.freeFrom) return gravity;
  return readEvenWeight(gravity, outside, mass, from, Infinity);
}
