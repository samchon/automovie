import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import type { IHumanMountedFrameReader } from "./IHumanMountedFrameReader";
import { carryHumanPoint } from "./carryHumanPoint";

/**
 * The model-aligned frame of a carrier's contact at each film second.
 * Parameter support: The carrier.
 * Parameter on: The carrier's subject id, for refusals.
 * Parameter id: The contact's id.
 * Returns: The reader.
 * When the carrier declares no such contact.
 */
export function HumanMountedFrame(
  support: IAutoMovieMotionHumanPropReader,
  on: string,
  id: string,
): IHumanMountedFrameReader {
  const contact: IAutoMovieAffordance | undefined =
    support.prop.affordances?.find(
      (a: IAutoMovieAffordance): boolean => a.id === id,
    );
  if (contact === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "frame",
      value: id,
      feasible: {
        kind: "alternatives",
        values: (support.prop.affordances ?? []).map(
          (a: IAutoMovieAffordance): string => a.id,
        ),
      },
      reason: `${on} declares no contact ${id} to plan the mounted figures in`,
      fix: "name the carrier's seat or pad",
    });
  const back: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    contact.frame.rotation,
  );
  const point: ReturnType<NonNullable<typeof support.prop.point>> | undefined =
    support.prop.point?.(id);
  return (t: number): IAutoMovieRigidTransform => {
    const read: ReturnType<
      ReturnType<NonNullable<typeof support.prop.point>>
    > = point?.(t, support.state?.(t) ?? {});
    if (read?.rotation !== undefined)
      return {
        position: read.point,
        rotation: AutoMovieEngineQuaternion.multiply(read.rotation, back),
      };
    const frame: IAutoMovieRigidTransform = support.frame(t);
    return {
      position: carryHumanPoint(frame, contact.frame.translation),
      rotation: frame.rotation,
    };
  };
}

export type { IHumanMountedFrameReader } from "./IHumanMountedFrameReader";

export { prepareHumanMountedFrameContact } from "./prepareHumanMountedFrameContact";

export { humanMountedFrameHeld } from "./humanMountedFrameHeld";

export { HUMAN_MOUNTED_FRAME_LOCAL } from "./HUMAN_MOUNTED_FRAME_LOCAL";

export { HUMAN_MOUNTED_FRAME_SURGE } from "./HUMAN_MOUNTED_FRAME_SURGE";

export { prepareHumanMountedFrameSurge } from "./prepareHumanMountedFrameSurge";

export { humanMountedFrameMove } from "./humanMountedFrameMove";

export { humanMountedFrameTraced } from "./humanMountedFrameTraced";

export { HUMAN_MOUNTED_FRAME_SKIN } from "./HUMAN_MOUNTED_FRAME_SKIN";

export { prepareHumanMountedFramePartnerHold } from "./prepareHumanMountedFramePartnerHold";
