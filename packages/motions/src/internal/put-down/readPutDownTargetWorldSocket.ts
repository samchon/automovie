import { AutoMovieCoreRigidTransform } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { admitPutDownRigidFrame } from "./admitPutDownRigidFrame";
import { readPutDownTargetSocketFrame } from "./readPutDownTargetSocketFrame";

/**
 * Read a receiver's socket with its frame and model findings. A rigid
 * aperture worn by the placing performer is checked in the receiver's
 * frame so the performer's own motion cancels.
 *
 * A receiver's displayed contact follows its articulation. Otherwise the
 * prop's rigid frame carries the declared socket.
 */
export function readPutDownTargetWorldSocket(
  reader: IAutoMovieMotionHumanPropReader,
  id: string,
  space: "world" | "receiver" = "world",
): (
  t: number,
) => IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieMotionError, null> {
  const { prop } = reader;
  const socket: ReturnType<typeof readPutDownTargetSocketFrame> = readPutDownTargetSocketFrame(
    reader,
    id,
  );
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
      const checked: ReturnType<typeof admitPutDownRigidFrame> =
        admitPutDownRigidFrame(`${prop.subject}.${id}`, moving, t);
      if (!checked.success || space === "world") return checked;
      const carrier: ReturnType<typeof admitPutDownRigidFrame> =
        admitPutDownRigidFrame(prop.subject, reader.frame(t), t);
      return carrier.success
        ? {
            ...checked,
            value: AutoMovieCoreRigidTransform.prepareRelative(carrier.value)(
              moving,
            ),
          }
        : carrier;
    }
    const world: ReturnType<typeof admitPutDownRigidFrame> = admitPutDownRigidFrame(
      prop.subject,
      reader.frame(t),
      t,
    );
    if (!world.success) return world;
    const local: ReturnType<typeof socket> = socket(t);
    if (space === "receiver") return local;
    return local.success
      ? {
          ...local,
          value: AutoMovieCoreRigidTransform.prepareCompose(world.value)(
            local.value,
          ),
        }
      : local;
  };
}
