import { AutoMovieGeometrySeparationOperations } from "@automovie/geometry";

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
 * @param demand A distance reading needs the rounded gap even for a lone core pair.
 *   A clearance proof can use its interval alone.
 * @returns Whether they may be nearer than `within`. On rejection a single
 *   certified core pair can still supply both bounds, and a ball against
 *   a mesh its lower bound, without witnesses.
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
  demand: "bounds" | "distance" = "bounds",
): boolean {
  const { trial, held, best } = work;
  work.bestGap = undefined;
  work.uncertainNear = Infinity;
  best.near = Infinity;
  best.far = Infinity;
  best.under = 0;
  best.over = 0;
  best.exhausted = false;
  let selected = false;
  let chosenGap: AutoMovieGeometrySeparationOperations.ISeparationGap | undefined;
  let chosenNear: number = Infinity;
  let chosenFar: number = Infinity;
  if (type === "apart") {
    const rank: boolean = a.length > 1 || b.length > 1;
    let known: boolean = false;
    for (const first of a)
      for (const second of b) {
        const singleCore = !rank && first.type === "convex" && second.type === "convex" &&
          !first.spread && !second.spread && !first.enclosure && !second.enclosure;
        // A mesh's faces compete even on a single link. A cut needs
        // the same supporting witnesses when it reports a breach.
        const resolve = rank || (singleCore && demand === "distance") ||
          (first.type === "surface" && second.type === "convex") ||
          (first.type === "convex" && second.type === "surface") ||
          (first.type === "surface" && second.type === "surface" && demand === "distance");
        trial.exhausted = false;
        trial.near = -Infinity;
        if (
          !readSolidDistance(type, first, atA, second, atB, places,
            Math.min(within, upperSum(best.far, best.over)), work, undefined, -Infinity,
            skipBall, resolve)
        ) {
          // A rejected mesh bounds only this pair. It gives no upper bound
          // because the nearest face may be in an unopened box.
          if (!rank && trial.near > within &&
            ((first.solid.kind === "sphere" && second.solid.kind === "mesh") ||
             (second.solid.kind === "sphere" && first.solid.kind === "mesh")))
            best.near = trial.near;
          if (singleCore && trial.far !== Infinity) {
            best.near = trial.near;
            best.far = trial.far;
          }
          continue;
        }
        // Shrinking either outer hull can only increase separation. Widen
        // each candidate before choosing a witness or pruning the next one.
        if (first.type === "convex" && first.enclosure) {
          trial.far = upperSum(trial.far, first.enclosure);
          work.trialGap = undefined;
        }
        if (second.type === "convex" && second.enclosure) {
          trial.far = upperSum(trial.far, second.enclosure);
          work.trialGap = undefined;
        }
        consider();
        best.near = Math.min(best.near, trial.near);
        best.under = Math.max(best.under, trial.under);
        if (trial.exhausted) best.exhausted = true;
        known = true;
      }
    return known;
  }
  const convex: boolean = b.every((wall) => wall.type === "convex");
  inner: for (const first of a) {
    let widest: number = -Infinity;
    let widestGap: AutoMovieGeometrySeparationOperations.ISeparationGap | undefined;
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
        false,
        demand === "distance",
      );
      best.under = Math.max(best.under, trial.under);
      // For containment, shrinking the wall reduces the margin, while
      // shrinking the object inside increases it.
      if (second.type === "convex" && second.enclosure) {
        trial.near = lowerSum(trial.near, -second.enclosure);
        work.trialGap = undefined;
      }
      if (first.type === "convex" && first.enclosure) {
        trial.far = upperSum(trial.far, first.enclosure);
        work.trialGap = undefined;
      }
      // Another wall can only increase this maximum. An equal reading leaves the first witness.
      if (bounded && (trial.near > limit ||
        (trial.near === limit && (limit === within || b.length === 1 || !chosenGap)))) continue inner;
      if (trial.near < widest || (trial.near === widest && (widest === -Infinity ||
        compareMargins(widest, work.trialGap, trial.far, widestGap, held.far) <= 0))) continue;
      widest = trial.near;
      widestGap = work.trialGap;
      // The next solid writes over the reading of this one.
      if (b.length > 1) {
        held.far = trial.far;
        copyReadout(trial, held);
      }
    }
    if (widest > limit || (widest === limit && (b.length === 1 || !chosenGap ||
      compareMargins(widest, widestGap, held.far, chosenGap, chosenFar) >= 0))) continue;
    if (b.length > 1) {
      // The union still gives only a lower bound. Keep the selected
      // wall's own margin to break ties with the next inner solid.
      chosenGap = widestGap;
      chosenFar = held.far;
      take(held, Infinity);
      // This answer is a bound on the union. A nearest-rounded margin
      // can exceed the true margin even for two identical walls.
      best.distance = widest;
    } else consider();
    best.near = Math.min(best.near, widest);
  }
  // A wall of triangles may leave less than was read, by its rounding.
  return lowerSum(best.near, -best.under) < within;

  // Compare two margins sharing a lower endpoint. An exact projection
  // between adjacent endpoints beats a point margin at the lower one.
  // Wider uncertainty intervals supply no such ordering.
  function compareMargins(
    lower: number,
    left: AutoMovieGeometrySeparationOperations.ISeparationGap | undefined,
    leftFar: number,
    right: AutoMovieGeometrySeparationOperations.ISeparationGap | undefined,
    rightFar: number,
  ): number {
    if (left && right) return AutoMovieGeometrySeparationOperations.compareSeparationGaps(left, right);
    if (left && rightFar === lower) return 1;
    if (right && leftFar === lower) return -1;
    return 0;
  }

  function consider(): void {
    // A rival interval can start below the winning witness. Its lower
    // bound still applies when the winner's exact excess is resolved.
    if (!work.trialGap && trial.near !== trial.far)
      work.uncertainNear = Math.min(work.uncertainNear, trial.near);
    if (trial.far > best.far) return;
    if (selected && trial.far === best.far) {
      // The lower endpoint of the link may come from a different solid.
      // Compare only the bounds of these two competing witnesses.
      if (!work.trialGap) return;
      if (chosenGap
        ? AutoMovieGeometrySeparationOperations.compareSeparationGaps(work.trialGap, chosenGap) >= 0
        : chosenNear !== best.far) return;
    }
    selected = true;
    chosenNear = trial.near;
    chosenGap = work.trialGap;
    work.bestGap = chosenGap;
    take(trial, trial.far);
  }

  function take(from: IClearanceReadout, far: number): void {
    best.far = far;
    best.over = from.over;
    copyReadout(from, best);
  }
}
