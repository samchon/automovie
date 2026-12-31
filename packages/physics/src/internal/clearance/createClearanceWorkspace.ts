import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometrySurfaceGapOperations,
  AutoMovieGeometrySeparationOperations,
} from "@automovie/geometry";

import type { IClearanceGround } from "./IClearanceGround";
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
  let separation = AutoMovieGeometrySeparationOperations.createSeparationWorkspace(cores);
  const spot: Float64Array = new Float64Array(7);
  let boundary: IClearanceGround["rings"] | undefined;
  let grids: bigint[][] | undefined;
  let retained: Map<IClearanceGround["rings"], bigint[][]> | undefined;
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
        separation = AutoMovieGeometrySeparationOperations.createSeparationWorkspace([
          ...cores, AutoMovieGeometrySurfaceGapOperations.createSurfaceGapTriangle(),
        ]);
        includesTriangle = true;
      }
      return separation;
    },
    surfaceTriangles: new Map(),
    groundRing(rings, index, ground) {
      if (boundary !== rings || !grids) {
        boundary = rings;
        // Only parts registered with this workspace live across poses.
        // A moving surface can supply a new immutable ring at each pose.
        if (ground && this.overlaps.has(ground)) {
          retained ??= new Map();
          grids = retained.get(rings);
          if (!grids) retained.set(rings, grids = []);
        } else grids = [];
      }
      const cached = grids[index];
      if (cached) return cached;
      const grid = AutoMovieGeometryBinary64Operations.finiteBinary64Grid([1, ...rings[index]!.flatMap(({ x, y }) => [x, y])]);
      grids[index] = grid;
      return grid;
    },
    releaseGround(ground) {
      retained?.delete(ground.rings);
      this.wallsByGround?.delete(ground);
      if (this.groundWalls?.ground === ground) delete this.groundWalls;
      if (boundary === ground.rings) {
        boundary = undefined;
        grids = undefined;
      }
    },
    surfaceBalls: new Map(),
    facetAxes: new Float64Array(20),
    surfaceAxes: new Map(),
    overlaps: new Map(solids.map((solid) => [solid, new Set()])),
    sunk: new Map(),
    found: AutoMovieGeometrySeparationOperations.createSeparation(),
    trial: createClearanceReadout(),
    trialGap: undefined,
    bestGap: undefined,
    uncertainNear: Infinity,
    searchError: { under: 0, over: 0 },
    held: createClearanceReadout(),
    best: createClearanceReadout(),
    spot,
    weights: new Float64Array(3),
    point: ball?.point ?? new Float64Array(3),
    way: ball?.way ?? new Float64Array(3),
  };
}
