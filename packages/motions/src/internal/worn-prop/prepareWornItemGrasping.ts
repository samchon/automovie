import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  prepareHumanHandAlignment,
} from "../hand-kinematics/prepareHumanHandAlignment";
import type { WornItemBendReader } from "./WornItemBendReader";
import { wornItemPoint } from "./wornItemPoint";
import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";

/**
 * Bind a handle and the fixed grip basis. Read the palm and finger directions
 * from the actual item frame at each sample.
 */
export function prepareWornItemGrasping(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  handle: IAutoMovieAffordance,
): WornItemBendReader {
  const rest: ReturnType<ReturnType<typeof humanHandPrepareOffset>> =
    humanHandPrepareOffset(body, side, "grip")();
  const align: ReturnType<typeof prepareHumanHandAlignment> =
    prepareHumanHandAlignment(rest);
  return (bend: IAutoMovieVector3): ReturnType<WornItemBendReader> =>
    (frame: IAutoMovieRigidTransform): IAutoMovieMotionHumanArmTarget.ITarget => {
      const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        frame.rotation,
        handle.frame.rotation,
      );
      return {
        surface: "grip",
        shape: "relaxed",
        point: wornItemPoint(frame, handle.frame.translation),
        rotation: align({
          normal: AutoMovieEngineVector3.scale(
            AutoMovieEngineQuaternion.rotateVector(turn, {
              x: 0,
              y: 1,
              z: 0,
            }),
            -1,
          ),
          forward: AutoMovieEngineQuaternion.rotateVector(turn, {
            x: 1,
            y: 0,
            z: 0,
          }),
        }),
        bend,
        offset: rest.point,
      };
    };
}
