import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartStepLocomote,
  IAutoMovieMotionHumanTimedOperation,
} from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanStep } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanStep";
import type { AutoMovieMotionHumanTerrain } from "../../templates/locomotion/terrain/AutoMovieMotionHumanTerrain";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { MEDIUM_WALK_CUTS } from "./MEDIUM_WALK_CUTS";
import { TRAVERSE_YIELDS } from "./TRAVERSE_YIELDS";

/** Walk a route through its media for as long as it takes. */
export function performMediumWalk(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTerrain.IMediumWalk>,
): ReturnType<typeof prepare> {
  const { to, via, medium }: AutoMovieMotionHumanTerrain.IMediumWalk =
    context.params;
  const walk: IAutoMovieMotionHumanTimedOperation<
    "travel",
    IAutoMovieMotionHumanPartStepLocomote<"start" | "end">
  > = AutoMovieMotionHumanStep.prepareLocomote({
    mode: "walk",
    path: [...(via ?? []), to],
    turn: "step",
    medium,
  });
  return prepare(context, {
    timing: { ...walk.clock, names: { end: "arrived" } },
    operands: [walk.operation],
  });
}

const prepare: ReturnType<typeof prepareBuiltinMotion<"travel", "arrived">> =
  prepareBuiltinMotion(() =>
    AutoMovieMotionCompiler.human<"travel", "arrived">({
      type: "human",
      timing: { type: "input" },
      base: { type: "input", operation: "stepLocomote", index: 0 },
      parts: [],
      policy: {
        family: "mediumWalk",
        decisive: "arrived",
        interrupts: MEDIUM_WALK_CUTS,
        yields: TRAVERSE_YIELDS,
      },
    }),
  );
