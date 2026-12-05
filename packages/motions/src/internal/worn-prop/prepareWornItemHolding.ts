import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHeld,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { WornItemBendReader } from "./WornItemBendReader";
import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";

/**
 * The target of the hand that holds the item, for the item on a frame: the
 * grip and the held item's inverse turn bound once for the item's moving path.
 * Parameter body: The body.
 * Parameter side: The holding hand.
 * Parameter held: The item in that hand's grip frame.
 * Returns: For the elbow's bend hint (world metres), a reader of the grip
 * socket's target and the hand's rotation for the item's world frame asked.
 */
export function prepareWornItemHolding(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  held: IAutoMovieMotionHumanHeld.IHeld,
): WornItemBendReader {
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    held.frame.rotation,
  );
  const offset: IAutoMovieVector3 = humanHandPrepareOffset(
    body,
    side,
    "grip",
  )().point;
  const position: IAutoMovieVector3 = held.frame.position;
  return (bend: IAutoMovieVector3): ReturnType<WornItemBendReader> =>
    (frame: IAutoMovieRigidTransform): IAutoMovieMotionHumanArmTarget.ITarget => {
      const rotation: IAutoMovieQuaternion =
        AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(frame.rotation, inverse),
        );
      return {
        surface: "grip",
        shape: "relaxed",
        point: AutoMovieEngineVector3.subtract(
          frame.position,
          AutoMovieEngineQuaternion.rotateVector(rotation, position),
        ),
        rotation,
        bend,
        offset,
      };
    };
}
