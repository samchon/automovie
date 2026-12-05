import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { preparePutDownTargetRequireRigid } from "./preparePutDownTargetRequireRigid";
import { preparePutDownTargetSocketFrame } from "./preparePutDownTargetSocketFrame";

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
  const { prop } = reader;
  const rigidSocket: (frame: IAutoMovieRigidTransform, t: number) => void =
    preparePutDownTargetRequireRigid(`${prop.subject}.${id}`);
  const rigidProp: (frame: IAutoMovieRigidTransform, t: number) => void =
    preparePutDownTargetRequireRigid(prop.subject);
  const socket: (t: number) => IAutoMovieRigidTransform =
    preparePutDownTargetSocketFrame(reader, id);
  const point: ReturnType<NonNullable<IAutoMovieMotionHumanProp["point"]>> | undefined =
    prop.point?.(id);
  return (t: number): IAutoMovieRigidTransform => {
    const placed: IAutoMovieMotionHumanProp.IPlacedPoint | undefined = point?.(
      t,
      reader.state?.(t) ?? {},
    );
    if (placed?.rotation !== undefined) {
      const moving: IAutoMovieRigidTransform = {
        position: placed.point,
        rotation: placed.rotation,
      };
      rigidSocket(moving, t);
      return moving;
    }
    const world: IAutoMovieRigidTransform = reader.frame(t);
    rigidProp(world, t);
    return AutoMovieEngineRigidTransform.prepareCompose(world)(socket(t));
  };
}
