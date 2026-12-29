import {
  AutoMovieGeometrySurfaceGapOperations,
  AutoMovieGeometrySeparationOperations as Separation,
} from "@automovie/geometry";

import type { IClearanceSolid } from "./IClearanceSolid";
import type { IClearanceWorkspace } from "./IClearanceWorkspace";
import { createClearanceReadout } from "./createClearanceReadout";

/** Create buffers for every pair of the given solids. */
export function createClearanceWorkspace(
  solids: readonly IClearanceSolid[],
  ball?: Pick<IClearanceWorkspace, "point" | "way">,
): IClearanceWorkspace {
  const cores = solids.flatMap((solid) => solid.type === "convex" ? [solid.corners] : []);
  let includesTriangle = cores.length < solids.length;
  if (includesTriangle) cores.push(AutoMovieGeometrySurfaceGapOperations.createSurfaceGapTriangle());
  let separation = Separation.createSeparationWorkspace(cores);
  const spot: Float64Array = new Float64Array(7);
  return {
    surfaceStack: [],
    cornerStack: [],
    leafBoxes: [],
    surfacePoint: spot.subarray(1),
    get separation() {
      return separation;
    },
    get surfaceSeparation() {
      // A changing shape can introduce a surface after the convex workspace was made.
      // Both sides reuse the same maximum core dimensions.
      if (!includesTriangle) {
        separation = Separation.createSeparationWorkspace([
          ...cores, AutoMovieGeometrySurfaceGapOperations.createSurfaceGapTriangle(),
        ]);
        includesTriangle = true;
      }
      return separation;
    },
    surfaceTriangles: new Map(),
    surfaceBalls: new Map(),
    facetAxes: new Float64Array(20),
    surfaceAxes: new Map(),
    overlaps: new Map(solids.map((solid) => [solid, new Set()])),
    sunk: new Map(),
    found: Separation.createSeparation(),
    trial: createClearanceReadout(),
    sphereCorner: -1,
    held: createClearanceReadout(),
    best: createClearanceReadout(),
    spot,
    weights: new Float64Array(3),
    point: ball?.point ?? new Float64Array(3),
    way: ball?.way ?? new Float64Array(3),
  };
}
