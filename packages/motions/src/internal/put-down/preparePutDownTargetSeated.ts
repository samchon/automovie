import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPutDown,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readPutDownTargetSocketFrame } from "./preparePutDownTargetSocketFrame";
import { readPutDownTargetWorldSocket } from "./preparePutDownTargetWorldSocket";

/**
 * The prop's frame in the frame of the socket it is set on (`onto`): the
 * inverse of its own `via` socket, so that socket lands on the receiving one,
 * as `of` places it; without a `via`, the socket's own frame, moved by how
 * far from the socket the prop rests where it is set through an opening
 * (`putDownAperture`).
 * Parameter context: The authored destination, props and entry second.
 * Returns: The prop's frame in the receiving socket's frame, metres and a
 * unit quaternion, at how far from the socket the prop rests, world metres; on
 * it when absent.
 * On onto when the prop's `via` socket is absent.
 */
export function preparePutDownTargetSeated(
  context: Pick<
    IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPutDown.IParams>,
    "params" | "prop" | "offset"
  >,
  onto: NonNullable<IAutoMovieMotionHumanPutDown.IParams["onto"]>,
  rested?: IAutoMovieVector3,
): IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieMotionError, null> {
  const via: string | undefined = onto.via;
  if (via === undefined) {
    if (rested === undefined) return { success: true, value: {
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
    } };
    const origin: ReturnType<ReturnType<typeof readPutDownTargetWorldSocket>> =
      readPutDownTargetWorldSocket(context.prop(onto.prop), onto.point)(context.offset);
    if (!origin.success) return origin;
    return { ...origin, value: {
      position: AutoMovieEngineQuaternion.rotateVector(AutoMovieEngineQuaternion.inverse(origin.value.rotation), rested),
      rotation: AutoMovieEngineQuaternion.identity(),
    } };
  }
  const source: ReturnType<ReturnType<typeof readPutDownTargetSocketFrame>> = readPutDownTargetSocketFrame(
    context.prop(context.params.prop),
    via,
  )(context.offset);
  if (!source.success) return source;
  const inverse: IAutoMovieRigidTransform["rotation"] =
    AutoMovieEngineQuaternion.inverse(source.value.rotation);
  const seated: IAutoMovieRigidTransform = {
    position: AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.scale(source.value.position, -1),
    ),
    rotation: inverse,
  };
  return { ...source, value: seated };
}
