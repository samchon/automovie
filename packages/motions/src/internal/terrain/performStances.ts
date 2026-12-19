import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanPartStanceSupport,
  IAutoMovieMotionHumanSupport,
} from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { SUPPORT_CUTS } from "./SUPPORT_CUTS";

/**
 * Bear the body on each stance in turn, for as long as the stances take. Stances
 * stated for each side play the side their rule picks.
 */
export function performStances(
  context: IAutoMovieMotionHumanActionContext<
    | IAutoMovieMotionHumanBase.ISupportStances
    | IAutoMovieMotionHumanSupport.ISided<IAutoMovieMotionHumanBase.ISupportStances>
  >,
): ReturnType<typeof prepare> {
  const { params }: typeof context = context;
  return prepare(
    context,
    "sided" in params
      ? {
          sided: {
            by: params.sided.by,
            left: { ...bind(params.sided.left), params: params.sided.left },
            right: { ...bind(params.sided.right), params: params.sided.right },
          },
        }
      : bind(params),
  );
}

/** The clock and the operation of one sequence of stances. */
function bind(
  params: IAutoMovieMotionHumanBase.ISupportStances,
): IAutoMovieMotionHumanBinding<"support"> {
  const operation: IAutoMovieMotionHumanPartStanceSupport =
    AutoMovieMotionHumanBase.support(params);
  return {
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
  };
}

const prepare: ReturnType<typeof AutoMovieMotionCompiler.human<"support">> =
    AutoMovieMotionCompiler.human<"support">({
      type: "human",
      timing: { type: "input" },
      base: { type: "input", operation: "stanceSupport", index: 0 },
      parts: [],
      policy: { family: "support", interrupts: SUPPORT_CUTS },
    });
