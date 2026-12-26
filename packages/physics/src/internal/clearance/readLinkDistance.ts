import type { IClearanceReadout } from "./IClearanceReadout";
import type { IClearanceSolid } from "./IClearanceSolid";
import type { IClearanceWorkspace } from "./IClearanceWorkspace";
import { copyReadout } from "./copyReadout";
import { readSolidDistance } from "./readSolidDistance";

/**
 * Read the distance of all solids of one link from all of another one, or with
 * `inside` the least that is left from a solid of A to the wall of B.
 *
 * Several solids of B may hold one of A together, where none of them does alone. Then
 * only the lower bound is known: the greatest margin that one of them leaves.
 *
 * @param work Its `best` receives the reading. Of equal ones the first in the order
 *   of the solids counts.
 * @returns Whether they are nearer than `within`. If not, `best` says no more.
 */
export function readLinkDistance(
  type: "apart" | "inside",
  a: readonly IClearanceSolid[],
  atA: number,
  b: readonly IClearanceSolid[],
  atB: number,
  places: Float64Array,
  within: number,
  work: IClearanceWorkspace,
): boolean {
  const { trial, best } = work;
  best.near = Infinity;
  best.far = Infinity;
  best.exhausted = false;
  if (type === "apart") {
    let known: boolean = false;
    for (const first of a)
      for (const second of b) {
        trial.exhausted = false;
        if (
          !readSolidDistance(type, first, atA, second, atB, places, Math.min(within, best.far), work)
        )
          continue;
        if (!known || trial.far < best.far) take(trial, trial.far);
        best.near = Math.min(best.near, trial.near);
        if (trial.exhausted) best.exhausted = true;
        known = true;
      }
    return known;
  }
  for (const first of a) {
    let widest: number = -Infinity;
    let holder: IClearanceSolid = b[0]!;
    for (const second of b) {
      trial.exhausted = false;
      readSolidDistance(type, first, atA, second, atB, places, Infinity, work);
      if (trial.near <= widest) continue;
      widest = trial.near;
      holder = second;
    }
    if (widest >= best.near) continue;
    best.near = widest;
    if (b.length > 1) {
      trial.exhausted = false;
      readSolidDistance(type, first, atA, holder, atB, places, Infinity, work);
    }
    take(trial, b.length > 1 ? Infinity : trial.far);
  }
  return best.near < within;

  function take(from: IClearanceReadout, far: number): void {
    best.far = far;
    copyReadout(from, best);
  }
}
