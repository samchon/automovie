import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBikeTransfer,
  IAutoMovieMotionHumanPartStandUp,
} from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { declareLineSide } from "./declareLineSide";

type Phase = "prepare" | "seatOff";

/** Get off the stopped bicycle entered on, landing short of the dismount line. */
export function bicycleDismount(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBikeTransfer>,
): ReturnType<typeof prepare> {
  const rise: IAutoMovieMotionHumanPartStandUp<"seatOff" | "end"> =
    AutoMovieMotionHumanBase.standUp({
      times: { seatOff: "seatOff", standing: "end" },
      push: "none",
    });
  return prepare(context, {
    timing: {
      phases: [
        {
          name: "prepare",
          length: AutoMovieMotionHumanBase.measureRise(rise, {
            end: "seatOff",
          }),
          event: false,
        },
        {
          name: "seatOff",
          length: AutoMovieMotionHumanBase.measureRise(rise, {
            start: "seatOff",
          }),
        },
      ],
      names: { end: "dismountLinePlant" },
    },
    operands: [
      rise,
      declareLineSide(context.params.line, "short", "seatOff", "end"),
    ],
  });
}

const prepare: ReturnType<
  typeof prepareBuiltinMotion<Phase, "dismountLinePlant">
> = prepareBuiltinMotion(() =>
  AutoMovieMotionCompiler.human<Phase, "dismountLinePlant">({
    type: "human",
    timing: { type: "input" },
    base: { type: "input", operation: "standUp", index: 0 },
    parts: [{ type: "input", operation: "keepClear", index: 1, over: [0] }],
    policy: { decisive: "dismountLinePlant" },
  }),
);
