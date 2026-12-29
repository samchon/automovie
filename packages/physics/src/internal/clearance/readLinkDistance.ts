import type { IClearanceReadout } from "./IClearanceReadout";
import type { IClearanceSolid } from "./IClearanceSolid";
import type { IClearanceWorkspace } from "./IClearanceWorkspace";
import { copyReadout } from "./copyReadout";
import { lowerSum } from "./lowerSum";
import { readSolidDistance } from "./readSolidDistance";
import { upperSum } from "./upperSum";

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
  skipBall: boolean = false,
): boolean {
  const { trial, held, best } = work;
  best.near = Infinity;
  best.far = Infinity;
  best.exhausted = false;
  if (type === "apart") {
    let known: boolean = false;
    for (const first of a)
      for (const second of b) {
        trial.exhausted = false;
        trial.near = -Infinity;
        if (
          !readSolidDistance(type, first, atA, second, atB, places, Math.min(within, best.far), work, undefined, -Infinity, skipBall)
        )
          continue;
        // Shrinking either outer hull can only increase separation. Widen
        // each candidate before choosing a witness or pruning the next one.
        if (first.type === "convex" && first.enclosure)
          trial.far = upperSum(trial.far, first.enclosure);
        if (second.type === "convex" && second.enclosure)
          trial.far = upperSum(trial.far, second.enclosure);
        if (!known || trial.far < best.far) take(trial, trial.far);
        best.near = Math.min(best.near, trial.near);
        if (trial.exhausted) best.exhausted = true;
        known = true;
      }
    return known;
  }
  const convex: boolean = b.every((wall) => wall.type === "convex");
  inner: for (const first of a) {
    let widest: number = -Infinity;
    const bounded: boolean = convex && first.type === "convex";
    const previous = b.length === 1 ? best.far : best.near;
    const limit: number = bounded ? Math.min(within, previous) : previous;
    for (const second of b) {
      trial.exhausted = false;
      readSolidDistance(
        type,
        first,
        atA,
        second,
        atB,
        places,
        Infinity,
        work,
        undefined,
        bounded ? widest : -Infinity,
      );
      // For containment, shrinking the wall reduces the margin, while
      // shrinking the object inside increases it.
      if (second.type === "convex" && second.enclosure)
        trial.near = lowerSum(trial.near, -second.enclosure);
      if (first.type === "convex" && first.enclosure)
        trial.far = upperSum(trial.far, first.enclosure);
      // Another wall can only increase this maximum. An equal reading leaves the first witness.
      if (bounded && trial.near >= limit) continue inner;
      if (trial.near <= widest) continue;
      widest = trial.near;
      // The next solid writes over the reading of this one.
      if (b.length > 1) copyReadout(trial, held);
    }
    if (widest >= limit) continue;
    if (b.length > 1) take(held, Infinity);
    else if (trial.far < best.far || best.near === Infinity) take(trial, trial.far);
    best.near = Math.min(best.near, widest);
  }
  return best.near < within;

  function take(from: IClearanceReadout, far: number): void {
    best.far = far;
    copyReadout(from, best);
  }
}
