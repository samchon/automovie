import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";

import type { IHumanWalkPrint } from "../../walk-footprints/IHumanWalkPrint";
import type { IHumanWalkStep } from "../../walk-footprints/IHumanWalkStep";

/** Read backwards travel from the prints and the pelvis's midswing heading. */
export function stepsBackward(from: IHumanWalkPrint, to: IHumanWalkStep): boolean {
  const x: number = to.ankle.x - from.ankle.x;
  const z: number = to.ankle.z - from.ankle.z;
  const travel: number = Math.hypot(x, z);
  const yaw: number = to.heading * AutoMovieEngineQuaternion.DEG2RAD;
  // Match the 120-degree backwards sector of walkLocomoteSolve.
  return (
    travel > AutoMovieEngineFilmTolerance.REFINEMENT &&
    x * Math.sin(yaw) + z * Math.cos(yaw) < -0.5 * travel
  );
}
