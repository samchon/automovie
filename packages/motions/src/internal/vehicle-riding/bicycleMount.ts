import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBikeTransfer,
} from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { declareLineSide } from "./declareLineSide";

type Phase = "descent" | "forward" | "seatContact" | "seated";

/**
 * Get onto a stopped bicycle's saddle from the ground past the mount line, the
 * feet going to the rests the saddle declares.
 *
 * The times are those of sitting down: 2 seconds with the trunk deepest at 45 %
 * and the seat bearing at 75 % (provisional for a saddle), then 1 second seated.
 */
export function bicycleMount(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBikeTransfer>,
): ReturnType<typeof prepare> {
  const { on, line }: IAutoMovieMotionHumanBikeTransfer = context.params;
  return prepare(context, {
    operands: [
      AutoMovieMotionHumanBase.sitDown({
        times: {
          forward: "forward",
          contact: "seatContact",
          seated: "seated",
        },
        seat: { type: "site", entity: on, site: "saddle" },
      }),
      declareLineSide(line, "past", "start", "forward"),
    ],
  });
}

const prepare: ReturnType<
  typeof prepareBuiltinMotion<Phase, "mountLinePlant">
> = prepareBuiltinMotion(() =>
  AutoMovieMotionCompiler.human<Phase, "mountLinePlant">({
    type: "human",
    timing: {
      type: "sequence",
      props: {
        phases: [
          { name: "descent", length: 0.9, event: false },
          { name: "forward", length: 0.6, event: false },
          { name: "seatContact", length: 0.5 },
          { name: "seated", length: 1, still: true },
        ],
        names: { start: "mountLinePlant" },
      },
    },
    base: { type: "input", operation: "support", index: 0 },
    parts: [{ type: "input", operation: "keepClear", index: 1, over: [0] }],
    policy: { decisive: "seatContact" },
  }),
);
