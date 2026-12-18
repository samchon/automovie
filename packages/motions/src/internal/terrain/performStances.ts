import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPartStanceSupport,
} from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { SUPPORT_CUTS } from "./SUPPORT_CUTS";

/** Bear the body on each stance in turn, for as long as the stances take. */
export function performStances(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBase.ISupportStances>,
): ReturnType<typeof prepare> {
  const operation: IAutoMovieMotionHumanPartStanceSupport =
    AutoMovieMotionHumanBase.support(context.params);
  return prepare(context, {
    timing: {
      phases: [
        {
          name: "support",
          length: { type: "operation", operation },
          fixed: true,
          event: false,
        },
      ],
    },
    operands: [operation],
  });
}

const prepare: ReturnType<typeof prepareBuiltinMotion<"support">> =
  prepareBuiltinMotion(() =>
    AutoMovieMotionCompiler.human<"support">({
      type: "human",
      timing: { type: "input" },
      base: { type: "input", operation: "stanceSupport", index: 0 },
      parts: [],
      policy: { family: "support", interrupts: SUPPORT_CUTS },
    }),
  );
