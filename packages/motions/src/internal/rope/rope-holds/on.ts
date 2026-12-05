import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionFrameTargetSite, IAutoMovieRigidTransform, IAutoMovieQuaternion, IAutoMovieVector3, IAutoMovieMotionHumanBase } from "@automovie/interface";
import { AutoMovieMotionHumanFrame } from "../../../authoring/AutoMovieMotionHumanFrame";

import type { IOn as IRopeHoldsOn } from "./IOn";
import { prepareTurnUp } from "./prepareTurnUp";

/**
 * Prepare the holds of a rope's line.
 * Parameter context: The crossing's context.
 * Parameter rope: The rope prop.
 * Parameter id: Its line affordance.
 * Returns: The hold builder.
 */
export function on(
  context: IAutoMovieMotionHumanActionContext,
  rope: string,
  id: string,
): IRopeHoldsOn {
  const site: IAutoMovieMotionFrameTargetSite = {
    type: "site",
    entity: rope,
    site: id,
  };
  const frame: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(
    context,
    { target: site },
  )(0);
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    frame.rotation,
  );
  const turnUp: ReturnType<typeof prepareTurnUp> = prepareTurnUp();
  return {
    at: (
      point: IAutoMovieVector3,
      normal: IAutoMovieVector3,
    ): IAutoMovieMotionHumanBase.IHoldTarget => ({
      type: "offset",
      of: site,
      axes: "world",
      transform: {
        position: AutoMovieEngineVector3.subtract(point, frame.position),
        rotation: turnUp(
          AutoMovieEngineQuaternion.rotateVector(inverse, normal),
        ),
      },
    }),
  };
}
