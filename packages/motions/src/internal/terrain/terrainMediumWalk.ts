import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanStep } from "../../authoring/AutoMovieMotionHumanStep";
import type { AutoMovieMotionHumanTerrain } from "../../terrain/AutoMovieMotionHumanTerrain";
import { MEDIUM_WALK_CUTS } from "./MEDIUM_WALK_CUTS";

/**
 * Walk on a level route with the pace and posture adapted to its media.
 */
export function terrainMediumWalk(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTerrain.IMediumWalk>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const { to, via, medium }: AutoMovieMotionHumanTerrain.IMediumWalk = context.params;
  const walk = AutoMovieMotionHumanStep.prepareLocomote(context, {
    mode: "walk",
    path: [...(via ?? []), to],
    turn: "step",
    ...(medium === undefined ? {} : { medium }),
  });
  if (!walk.success && walk.value === null) return { ...walk, value: null };
  const travel: NonNullable<typeof walk.value> = walk.value!;
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "travel" | "arrived" | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "travel", length: travel.end, fixed: true, event: false }],
    names: walk.success ? { end: "arrived" } : {},
  });
  const base: ReturnType<typeof travel.place> = travel.place({ phases, start: "travel", end: "end" });
  const warnings = [...new Set([...(walk.warnings ?? []), ...(base.warnings ?? [])])];
  if (!base.success)
    return {
      success: false,
      value: null,
      errors: [...new Set([...(walk.success ? [] : walk.errors), ...base.errors])],
      warnings,
    };
  const value: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: base.value,
    parts: [],
    family: "mediumWalk",
    ...(walk.success ? { decisive: "arrived" } : {}),
    interrupts: MEDIUM_WALK_CUTS,
    yields: ["head", "leftArm", "rightArm", "leftHand", "rightHand"],
  });
  return { ...walk, value, warnings };
}
