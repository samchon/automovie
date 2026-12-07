import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { FORWARD } from "../reference-frames/FORWARD";
import { LEFT } from "../reference-frames/LEFT";
import type { IWallRunHumanWallRunWall as IWall } from "./IWallRunHumanWallRunWall";
import { wallRunHumanWallRunFlat as flat } from "./wallRunHumanWallRunFlat";
import { wallRunHumanWallRunUpTo as upTo } from "./wallRunHumanWallRunUpTo";

/**
 * A wall's named face, read from its frame at the act's start.
 */
export function wallRunHumanWallRunFace(
  context: IAutoMovieMotionHumanActionContext,
  subject: string,
  id: string,
): IWall {
  const reader: IAutoMovieMotionHumanPropReader = context.prop(subject);
  const affordance: IAutoMovieAffordance | undefined =
    reader.prop.affordances?.find(
      (item: IAutoMovieAffordance): boolean => item.id === id,
    );
  if (
    reader.prop.motion !== undefined ||
    affordance?.width === undefined ||
    affordance.width <= 0
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "face",
      value: id,
      reason: `${subject} has no fixed face ${id} with a width`,
      fix: "stage the performer against a fixed wall within reach",
    });
  const world: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(
    context,
    { target: { type: "root", entity: subject } },
  )(0);
  const site: IAutoMovieMotionFrameTargetSite = {
    type: "site",
    entity: subject,
    site: id,
  };
  const frame: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(
    context,
    { target: site },
  )(0);
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    frame.rotation,
  );
  return {
    center: { ...world.position, y: 0 },
    floor: context.entry.posture.root.y,
    // A wall's outward normal is its own FORWARD and its run its own LEFT.
    normal: flat(AutoMovieEngineQuaternion.rotateVector(world.rotation, FORWARD)),
    axis: flat(AutoMovieEngineQuaternion.rotateVector(world.rotation, LEFT)),
    at: (
      point: IAutoMovieVector3,
      normal: IAutoMovieVector3,
    ): IAutoMovieMotionHumanBase.IHoldTarget => ({
      type: "offset",
      of: site,
      transform: {
        position: AutoMovieEngineQuaternion.rotateVector(
          inverse,
          AutoMovieEngineVector3.subtract(point, frame.position),
        ),
        rotation: AutoMovieEngineQuaternion.multiply(inverse, upTo(normal)),
      },
    }),
  };
}
