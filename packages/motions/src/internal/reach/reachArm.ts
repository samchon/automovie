import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";
import { joinHumanParts } from "../part-composition/joinHumanParts";

/**
 * An arm moved through its stages as one trajectory: goals reached and held,
 * strokes repeated, paths traced, then back to rest at `back`, or left at the
 * last stage when `back` is absent (a lift, a take).
 */
export function reachArm<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IArm<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const prepared: ReturnType<typeof AutoMovieMotionHumanReach.prepareArm> = AutoMovieMotionHumanReach.prepareArm(context, props);
  for (const warning of prepared.warnings ?? []) context.notice?.(warning);
  const { base, part }: Extract<typeof prepared, { success: true }>["value"] = requireHumanValidation(prepared);
  return joinHumanParts([...base, part]);
}
