import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanSwimImmersed,
} from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanWater } from "../../primitives/human/perform/AutoMovieMotionHumanWater";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Lets still water carry the body for the authored seconds. */
export function swimmingImmersed(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSwimImmersed>,
): ReturnType<typeof prepare> {
  const { water, speed, stroke }: IAutoMovieMotionHumanSwimImmersed = context.params;
  return prepare(context, {
    operands: [
      AutoMovieMotionHumanWater.immersed({
        water, speed, stroke, start: "start", end: "end",
      }),
    ],
  });
}

const prepare: ReturnType<typeof prepareBuiltinMotion<"immersed">> =
  prepareBuiltinMotion(() =>
    AutoMovieMotionCompiler.human<"immersed">({
      type: "human",
      timing: {
        type: "sequence",
        props: {
          phases: [
            {
              name: "immersed",
              length: { type: "parameter", name: "duration" },
              fixed: true,
              event: false,
            },
          ],
        },
      },
      base: { type: "input", operation: "immersed", index: 0 },
      parts: [],
      policy: { family: "swim" },
    }));
