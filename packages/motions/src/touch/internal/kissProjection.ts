import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanLean,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";

/*
 * Aim the hip-to-mouth vector at the horizontal projection of the skin. A roll
 * about local forward sets the sideways component. Pitch about local left then
 * sets the forward component without changing the first. The upright roots of
 * both sine equations keep the body above the hips.
 * Parameter entry: The initial trunk angles.
 * Parameter hip: The pivot, world metres.
 * Parameter mouth: The mouth with the current head angles, world metres.
 * Returns: For the actual skin point, world metres, added pitch and roll in
 * degrees, or null outside the rigid reach.
 */
export function prepareKissProjection(
  entry: IAutoMovieMotionHumanPosture,
  hip: IAutoMovieVector3,
  mouth: IAutoMovieVector3,
): (target: IAutoMovieVector3) => IAutoMovieMotionHumanLean.IAngles | null {
  const unyawed: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    humanPostureHeading({
      yaw: entry.yaw,
      pitch: 0,
      roll: 0,
    }),
  );
  const held: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(humanPostureHeading(entry)),
    AutoMovieEngineVector3.subtract(mouth, hip),
  );
  const lateral: number = Math.hypot(held.x, held.y);
  const lateralSquared: number = lateral * lateral;
  const rollAtRest: number = Math.atan2(held.x, held.y);
  const degrees: number = 180 / Math.PI;
  return (target: IAutoMovieVector3): IAutoMovieMotionHumanLean.IAngles | null => {
    const goal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      unyawed,
      AutoMovieEngineVector3.subtract(target, hip),
    );
    if (lateral === 0 || Math.abs(goal.x) > lateral) return null;
    const roll: number =
      rollAtRest - Math.asin(goal.x / lateral);
    const up: number = Math.sqrt(
      Math.max(0, lateralSquared - goal.x * goal.x),
    );
    const sagittal: number = Math.hypot(up, held.z);
    if (sagittal === 0 || Math.abs(goal.z) > sagittal) return null;
    const pitch: number = Math.asin(goal.z / sagittal) - Math.atan2(held.z, up);
    return {
      roll: roll * degrees - entry.roll,
      pitch: pitch * degrees - entry.pitch,
    };
  };
}
