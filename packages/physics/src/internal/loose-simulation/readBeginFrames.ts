import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { readLinkFrames } from "./readLinkFrames";

/** Read where each link of a body stands against its root at a second. */
export function readBeginFrames(
  { rig, pieces }: Pick<AutoMoviePhysicsLooseSimulation.IBody, "rig" | "pieces">,
  second: number,
): readonly Float64Array[] {
  const value: Float64Array = new Float64Array(1);
  return readLinkFrames(
    rig,
    rig.coordinates.map(({ rest }, coordinate) => {
      const curve = pieces?.coordinates[coordinate];
      if (!curve) return pieces?.still[coordinate] ?? rest;
      Cubic.readStagedCurve(curve, second, "right", value);
      return value[0];
    }),
  );
}
