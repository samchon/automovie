import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPutDown,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePutDownTargetSocketFrame } from "./preparePutDownTargetSocketFrame";
import { preparePutDownTargetWorldSocket } from "./preparePutDownTargetWorldSocket";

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
): (rested?: IAutoMovieVector3) => IAutoMovieRigidTransform {
  const via: string | undefined = context.params.onto?.via;
  if (via === undefined)
    return (rested?: IAutoMovieVector3): IAutoMovieRigidTransform => ({
      position:
        rested === undefined
          ? { x: 0, y: 0, z: 0 }
          : AutoMovieEngineQuaternion.rotateVector(
              AutoMovieEngineQuaternion.inverse(
                preparePutDownTargetWorldSocket(
                  context.prop(context.params.onto!.prop),
                  context.params.onto!.point,
                )(context.offset).rotation,
              ),
              rested,
            ),
      rotation: AutoMovieEngineQuaternion.identity(),
    });
  const source: IAutoMovieRigidTransform = preparePutDownTargetSocketFrame(
    context.prop(context.params.prop),
    via,
  )(context.offset);
  const inverse: IAutoMovieRigidTransform["rotation"] =
    AutoMovieEngineQuaternion.inverse(source.rotation);
  const seated: IAutoMovieRigidTransform = {
    position: AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.scale(source.position, -1),
    ),
    rotation: inverse,
  };
  return (): IAutoMovieRigidTransform => seated;
}
