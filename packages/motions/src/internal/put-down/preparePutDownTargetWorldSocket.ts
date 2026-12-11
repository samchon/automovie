import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { admitPutDownRigidFrame } from "./preparePutDownTargetRequireRigid";
import { readPutDownTargetSocketFrame } from "./preparePutDownTargetSocketFrame";
import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";

/**
 * Read the socket in world metres at a film second. A receiver that publishes
 * its contacts' displayed frames (a horse's head, a carrier on a moving body)
 * is read there, so the socket follows what moves within the prop; otherwise
 * the prop's rigid frame carries its declared socket.
 */
export function preparePutDownTargetWorldSocket(
  reader: IAutoMovieMotionHumanPropReader,
  id: string,
): (t: number) => IAutoMovieRigidTransform {
  const read = readPutDownTargetWorldSocket(reader, id);
  return (t) => requireHumanValidation(read(t));
}

/** Read a receiver's world socket with its fitted frame and model findings. */
export function readPutDownTargetWorldSocket(
  reader: IAutoMovieMotionHumanPropReader,
  id: string,
): (t: number) => IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieMotionError, null> {
  const { prop } = reader;
  const socket = readPutDownTargetSocketFrame(reader, id);
  const point: ReturnType<NonNullable<IAutoMovieMotionHumanProp["point"]>> | undefined =
    prop.point?.(id);
  return (t) => {
    const placed: IAutoMovieMotionHumanProp.IPlacedPoint | undefined = point?.(
      t,
      reader.state?.(t) ?? {},
    );
    if (placed?.rotation !== undefined) {
      const moving: IAutoMovieRigidTransform = {
        position: placed.point,
        rotation: placed.rotation,
      };
      return admitPutDownRigidFrame(`${prop.subject}.${id}`, moving, t);
    }
    const world = admitPutDownRigidFrame(prop.subject, reader.frame(t), t);
    if (!world.success) return world;
    const local = socket(t);
    return local.success
      ? { ...local, value: AutoMovieEngineRigidTransform.prepareCompose(world.value)(local.value) }
      : local;
  };
}
