import { AutoMovieGeometrySeparationOperations as Separation } from "@automovie/geometry";

import type { IClearanceSolid } from "./IClearanceSolid";
import type { IClearanceWorkspace } from "./IClearanceWorkspace";
import { createClearanceReadout } from "./createClearanceReadout";
import { packTriangle } from "./packTriangle";

/** Create buffers for every pair of the given solids. */
export function createClearanceWorkspace(
  solids: readonly IClearanceSolid[],
): IClearanceWorkspace {
  const triangle: Separation.ISeparationCore = packTriangle(
    Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0),
    0,
  );
  return {
    separation: Separation.createSeparationWorkspace([
      triangle,
      ...solids.flatMap((solid) => solid.type === "convex" ? [solid.corners] : []),
    ]),
    found: Separation.createSeparation(),
    trial: createClearanceReadout(),
    best: createClearanceReadout(),
    spot: new Float64Array(7),
    weights: new Float64Array(3),
    point: new Float64Array(3),
    way: new Float64Array(3),
  };
}
