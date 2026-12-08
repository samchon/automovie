import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPutDown,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { preparePutDownTargetSocketFrame } from "./preparePutDownTargetSocketFrame";
import { preparePutDownTargetWorldSocket } from "./preparePutDownTargetWorldSocket";

/**
 * The fixed world frame a prop takes on the receiver's socket.
 */
export function preparePutDownSocketTarget(
  context: Pick<
    IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPutDown.IParams>,
    "params" | "prop" | "offset"
  >,
  onto: NonNullable<IAutoMovieMotionHumanPutDown.IParams["onto"]>,
): IAutoMovieRigidTransform {
  const destination: IAutoMovieRigidTransform = preparePutDownTargetWorldSocket(
    context.prop(onto.prop),
    onto.point,
  )(context.offset);
  if (onto.via === undefined) return destination;

  const source: IAutoMovieRigidTransform = preparePutDownTargetSocketFrame(
    context.prop(context.params.prop),
    onto.via,
  )(context.offset);
  const rotation: IAutoMovieRigidTransform["rotation"] =
    AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        destination.rotation,
        AutoMovieEngineQuaternion.inverse(source.rotation),
      ),
    );
  return {
    position: AutoMovieEngineVector3.subtract(
      destination.position,
      AutoMovieEngineQuaternion.rotateVector(rotation, source.position),
    ),
    rotation,
  };
}
