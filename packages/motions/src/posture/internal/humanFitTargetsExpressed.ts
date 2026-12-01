import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieHumanoidBone, IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import type { IHumanFitTargetsReading } from "./IHumanFitTargetsReading";
import type { IHumanFitTargetsFrame } from "./IHumanFitTargetsFrame";

/*
 * Express the effector and its turn in the supplied goal frame.
 */
export function humanFitTargetsExpressed(
  r: IHumanFitTargetsReading,
  k: number,
  position: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
  bone?: AutoMovieHumanoidBone,
): IHumanFitTargetsFrame {
  const inverse: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.inverse(rotation);
  return {
    point: AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(r.points[k]!, position),
    ),
    turn: AutoMovieEngineQuaternion.multiply(inverse, r.turns[k]!),
    anchor: { bone, inverse },
  };
}
