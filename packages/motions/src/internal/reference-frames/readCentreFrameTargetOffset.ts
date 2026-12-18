import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTargetCentre,
  IAutoMovieMotionFrameTargetOffset,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieResult,
} from "@automovie/interface";

import { IDENTITY } from "./IDENTITY";
import { readRoundPropSphere } from "./readRoundPropSphere";

/** Place a round prop's centre on its root, with the prop's own axes. */
export function readCentreFrameTargetOffset(
  context: Pick<IAutoMovieMotionHumanActionContext, "prop" | "subject">,
  { entity }: IAutoMovieMotionFrameTargetCentre,
): IAutoMovieResult<IAutoMovieMotionFrameTargetOffset, IAutoMovieMotionError, null> {
  const sphere: ReturnType<typeof readRoundPropSphere> = readRoundPropSphere(
    context,
    entity,
    "target.entity",
  );
  return sphere.success
    ? {
        ...sphere,
        value: {
          type: "offset",
          of: { type: "root", entity },
          transform: { position: sphere.value.centre, rotation: IDENTITY },
        },
      }
    : sphere;
}
