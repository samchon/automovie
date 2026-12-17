import {
  AutoMovieCoreRigidTransform,
} from "@automovie/core";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionFrameTargetSurfacePatch,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import type { EntityStage } from "./EntityStage";
import type { HumanFrameAtResult } from "./HumanFrameAtResult";
import { IDENTITY } from "./IDENTITY";
import { prepareDerivedFrameTarget } from "./prepareDerivedFrameTarget";
import { prepareEnteredFrameTarget } from "./prepareEnteredFrameTarget";
import { prepareRefusedFrameTarget } from "./prepareRefusedFrameTarget";
import { readFrameTargetAffordance } from "./readFrameTargetAffordance";

/**
 * Go across a surface along its Z, from the edge on one side to the other.
 *
 * The near edge is settled as the action is entered, so it stays near while the
 * performer crosses.
 *
 * @param stage Binds a target that this one names.
 */
export function prepareDepthFrameTarget(
  context: IAutoMovieMotionHumanActionContext,
  surface: IAutoMovieMotionFrameTargetSite,
  placement: IAutoMovieMotionFrameTargetSurfacePatch.IDepth,
  stage: (target: IAutoMovieMotionFrameTarget) => EntityStage,
): EntityStage {
  const share: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "target.placement.share",
    placement.share,
    { kind: "range", minimum: 0, maximum: 1, unit: "" },
  );
  if (!share.success) return prepareRefusedFrameTarget(context.subject, share);
  const site: ReturnType<typeof readFrameTargetAffordance<"depth">> =
    readFrameTargetAffordance(context, surface, "depth");
  if (!site.success) return prepareRefusedFrameTarget(context.subject, site);
  const inward: number = site.value.depth * (0.5 - share.value);
  const of: EntityStage = stage(surface);
  return prepareDerivedFrameTarget(
    [
      of,
      prepareEnteredFrameTarget(context, of),
      prepareEnteredFrameTarget(context, stage(placement.from)),
    ],
    () =>
      ([now, entered, from]: readonly IAutoMovieRigidTransform[]): ReturnType<HumanFrameAtResult> => ({
        success: true,
        value: AutoMovieCoreRigidTransform.prepareCompose(now!)({
          position: {
            x: 0,
            y: 0,
            z:
              AutoMovieCoreRigidTransform.prepareRelative(entered!)(from!)
                .position.z < 0
                ? -inward
                : inward,
          },
          rotation: IDENTITY,
        }),
      }),
  );
}
