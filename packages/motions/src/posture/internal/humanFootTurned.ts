import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanFoot, IAutoMovieQuaternion } from "@automovie/interface";

/*
 * A placement turned on the floor about its ankle's vertical.
 * Parameter foot: The placement.
 * Parameter degrees: The turn about +Y, degrees.
 * Returns: The turned placement; the same one for no turn.
 */
export function humanFootTurned(
  foot: IAutoMovieMotionHumanFoot.IPlacement,
  degrees: number,
): IAutoMovieMotionHumanFoot.IPlacement {
  if (degrees === 0) return foot;
  return {
    ankle: foot.ankle,
    rotation: AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(YAW(degrees), foot.rotation),
    ),
  };
}

/*
 * The unchanged world-up axis shared only as axis-angle scalar preparation.
 */
const YAW: (angleDeg: number) => IAutoMovieQuaternion =
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
