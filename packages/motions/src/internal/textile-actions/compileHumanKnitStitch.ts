import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import type { AutoMovieMotionHumanTasks } from "../../templates/everyday/tasks/AutoMovieMotionHumanTasks";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Admitted grips, then the steady arm, the trace and any fingers over the trace. */
export function compileHumanKnitStitch(
  carries: 1 | 2,
): ReturnType<typeof AutoMovieMotionCompiler.human<AutoMovieMotionHumanTasks.KnitInstant>> {
  return prepareBuiltinMotion<AutoMovieMotionHumanTasks.KnitInstant>(() =>
    AutoMovieMotionCompiler.human<AutoMovieMotionHumanTasks.KnitInstant>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      independentPrefix: carries,
      parts: [
        { type: "input", operation: "custodyCarry", index: 3 },
        ...(carries === 2 ? [{ type: "prepared", index: 0 } as const] : []),
        { type: "input", operation: "poseKeys", index: 0, stopOnRefusal: true },
        { type: "input", operation: "traceAlong", index: 1 },
        {
          type: "input",
          operation: "handSequence",
          index: 2,
          over: [carries + 2],
          skipEmpty: true,
        },
      ],
      policy: { decisive: "drawn" },
    }),
  );
}
