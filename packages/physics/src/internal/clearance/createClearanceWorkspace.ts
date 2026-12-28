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
): IClearanceWorkspace {
  const { createSurfaceGapTriangle } = AutoMovieGeometrySurfaceGapOperations;
  const triangles: IClearanceWorkspace["triangles"] = [
    createSurfaceGapTriangle(),
    createSurfaceGapTriangle(),
  ];
  const spot: Float64Array = new Float64Array(7);
  return {
    surfaceStack: [],
    cornerStack: [],
    leafBoxes: [],
    surfacePoint: spot.subarray(1),
    separation: Separation.createSeparationWorkspace([
      ...triangles,
      ...solids.flatMap((solid) => solid.type === "convex" ? [solid.corners] : []),
    ]),
    triangles,
    surfaceTriangles: new Map(),
    surfaceBalls: new Map(),
    facetAxes: new Float64Array(20),
    surfaceAxes: new Map(),
    overlaps: new Map(solids.map((solid) => [solid, new Set()])),
    sunk: new Map(),
    found: Separation.createSeparation(),
    trial: createClearanceReadout(),
    held: createClearanceReadout(),
    best: createClearanceReadout(),
    spot,
    weights: new Float64Array(3),
    point: new Float64Array(3),
    way: new Float64Array(3),
  };
}
