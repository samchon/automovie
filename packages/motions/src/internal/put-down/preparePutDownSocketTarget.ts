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
} from "@automovie/interface";

import { readPutDownTargetSocketFrame } from "./preparePutDownTargetSocketFrame";
import { readPutDownTargetWorldSocket } from "./preparePutDownTargetWorldSocket";

/** Align the placed and receiving sockets after both frames have admitted. */
export function readPutDownSocketTarget(
  context: Pick<IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPutDown.IParams>, "params" | "prop" | "offset">,
  onto: NonNullable<IAutoMovieMotionHumanPutDown.IParams["onto"]>,
): IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieMotionError, null> {
  const receiving: ReturnType<ReturnType<typeof readPutDownTargetWorldSocket>> = readPutDownTargetWorldSocket(
    context.prop(onto.prop),
    onto.point,
  )(context.offset);
  if (onto.via === undefined) return receiving;

  const carried: ReturnType<ReturnType<typeof readPutDownTargetSocketFrame>> = readPutDownTargetSocketFrame(
    context.prop(context.params.prop),
    onto.via,
  )(context.offset);
  const warnings: readonly IAutoMovieMotionError[] = [...(receiving.warnings ?? []), ...(carried.warnings ?? [])];
  if (!receiving.success || !carried.success) return {
    success: false,
    value: null,
    errors: [...(receiving.success ? [] : receiving.errors), ...(carried.success ? [] : carried.errors)],
    warnings,
  };
  const destination: IAutoMovieRigidTransform = receiving.value;
  const source: IAutoMovieRigidTransform = carried.value;
  const rotation: IAutoMovieRigidTransform["rotation"] =
    AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        destination.rotation,
        AutoMovieEngineQuaternion.inverse(source.rotation),
      ),
    );
  const value: IAutoMovieRigidTransform = {
    position: AutoMovieEngineVector3.subtract(
      destination.position,
      AutoMovieEngineQuaternion.rotateVector(rotation, source.position),
    ),
    rotation,
  };
  return { success: true, value, ...(warnings.length === 0 ? {} : { warnings }) };
}
