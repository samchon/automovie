import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetAgainst,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { readHumanStruck } from "../motion-compiler/composition/readHumanStruck";

/**
 * State the place another performer's action names as a target of its own:
 * the performer's struck region, or the point along the blade it wields, from
 * the grip toward its tip (`point` when the action names none), with the
 * performer's heading on the floor as its axes.
 */
export function readAgainstFrameTarget(
  context: Pick<IAutoMovieMotionHumanActionContext, "action" | "subject" | "offset">,
  target: IAutoMovieMotionFrameTargetAgainst,
): IAutoMovieResult<IAutoMovieMotionFrameTarget, IAutoMovieMotionError, null> {
  if (target.part === "struck") {
    const struck: ReturnType<typeof readHumanStruck> = readHumanStruck(
      context,
      target.against,
      "target.against",
    );
    return struck.success
      ? { success: true, value: { type: "site", site: struck.value.region } }
      : struck;
  }
  const placed: ReturnType<typeof context.action> = context.action(target.against);
  if (!placed.success) return placed;
  const { blade, tip }: { blade?: string; tip?: string } = placed.value.params;
  if (blade === undefined)
    return refuseHumanMotion({
      kind: "parameter",
      axis: "target.against",
      value: target.against,
      reason: "the other action wields no blade",
      fix: "name the anchor of an action that wields a held blade",
    }, context.offset);
  return {
    success: true,
    value: {
      type: "between",
      a: { type: "site", entity: blade, site: "grip" },
      b: { type: "site", entity: blade, site: tip ?? "point" },
      share: target.share ?? 0.5,
      axes: "root",
    },
  };
}
