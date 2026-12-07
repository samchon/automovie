import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanMountPushSquare } from "./HumanMountPushSquare";
import { prepareHumanMountPushTurned } from "./prepareHumanMountPushTurned";

/**
 * The knee's pole for a swinging foot, a thigh off the leg's middle and
 * square to the leg: a pole carried as a point could cross the leg as the hip
 * moves over the seat, and the knee would flip. Its direction starts where an
 * unturned hip points the knee, the leg's line turned a right angle forward
 * in the body's sagittal plane (forward under a hanging foot, down behind a
 * foot swung back, up over a foot raised ahead), and turns on the shortest
 * arc to the rest's own pole as the foot swings.
 * Parameter body: The body, whose thigh length is read.
 * Returns: The pole in world metres, for the hip joint, the swinging ankle,
 * the body's level facing (a unit vector), the direction from the hip to the
 * rest's own pole and the ratio, 0 as the foot leaves to 1 as it arrives.
 */
export function prepareHumanMountPushPole(
  body: IAutoMovieMotionHumanBody,
): (
  hip: IAutoMovieVector3,
  ankle: IAutoMovieVector3,
  facing: IAutoMovieVector3,
  rest: IAutoMovieVector3,
  ratio: number,
) => IAutoMovieVector3 {
  const thigh: number = body.measure.thigh;
  return (
    hip: IAutoMovieVector3,
    ankle: IAutoMovieVector3,
    facing: IAutoMovieVector3,
    rest: IAutoMovieVector3,
    ratio: number,
  ): IAutoMovieVector3 => {
    const line: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(ankle, hip),
    );
    const natural: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.scale(facing, -line.y),
      { x: 0, y: AutoMovieEngineVector3.dot(line, facing), z: 0 },
    );
    const from: IAutoMovieVector3 =
    AutoMovieEngineVector3.length(natural) > 1e-6 ? natural : facing;
    const aimed: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      prepareHumanMountPushTurned(from, rest)(ratio),
      from,
    );
    const off: IAutoMovieVector3 = HumanMountPushSquare(aimed, line) ??
    HumanMountPushSquare(from, line) ?? { x: 0, y: 0, z: 0 };
    return AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.prepareLerp(hip, ankle)(0.5),
      AutoMovieEngineVector3.scale(off, thigh),
    );
  };
}
