import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineSwingTwistBasis,
} from "@automovie/engine";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { UP } from "../../reference-frames/UP";

/**
 * The turn about the foot bone's +Y that brings the foot's own long axis onto
 * +Z, and so its own lateral axis onto +X, whatever toe-out its rest gives the
 * bone. The foot's long axis runs from the heel to the metatarsal heads, the
 * line the foot progression angle is measured from (Perry and Burnfield,
 * Gait Analysis, 2nd ed., ch. 9); the body names both ends as the `heel*`
 * socket under the heel and the `ball*` socket under the metatarsophalangeal
 * joints (`AutoMovieHumanoidSocket`), each on the foot bone in its rest
 * frame.
 * Parameter heel: The foot's heel socket.
 * Parameter ball: The same foot's ball socket.
 * Returns: The turn, or undefined when the bone's +Z already runs along the
 * foot.
 */
export function readMountFootTurn(
  heel: IAutoMovieHumanoidSurfaces.IFrame,
  ball: IAutoMovieHumanoidSurfaces.IFrame,
): IAutoMovieQuaternion | undefined {
  const across: number = ball.point.x - heel.point.x;
  if (across === 0) return undefined;
  return AutoMovieEngineQuaternion.prepareAxisAngle(UP)(
    Math.atan2(-across, ball.point.z - heel.point.z) *
      AutoMovieEngineSwingTwistBasis.DEG,
  );
}
