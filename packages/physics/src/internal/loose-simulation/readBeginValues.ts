import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";

/** Read the value of each coordinate of a body at a second, metres, degrees or shares. */
export function readBeginValues(
  { rig, pieces }: Pick<AutoMoviePhysicsLooseSimulation.IBody, "rig" | "pieces">,
  second: number,
): readonly number[] {
  const value: Float64Array = new Float64Array(1);
  return rig.coordinates.map(({ rest }, coordinate) => {
    const curve = pieces?.coordinates[coordinate];
    if (!curve) return pieces?.still[coordinate] ?? rest;
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, "right", value);
    return value[0];
  });
}
