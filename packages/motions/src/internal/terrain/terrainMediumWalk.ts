import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanStep,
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
): IAutoMovieMotionHumanPrepared {
  const { to, via, medium }: AutoMovieMotionHumanTerrain.IMediumWalk = context.params;
  const walk: IAutoMovieMotionHumanStep.IPreparedLocomotion =
    AutoMovieMotionHumanStep.prepareLocomote(context, {
      mode: "walk",
      path: [...(via ?? []), to],
      turn: "step",
      ...(medium === undefined ? {} : { medium }),
    });
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "travel" | "arrived" | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "travel", length: walk.end, fixed: true, event: false }],
    names: { end: "arrived" },
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: walk.place({ phases, start: "travel", end: "end" }),
    parts: [],
    family: "mediumWalk",
    decisive: "arrived",
    interrupts: MEDIUM_WALK_CUTS,
    yields: ["head", "leftArm", "rightArm", "leftHand", "rightHand"],
  });
}
