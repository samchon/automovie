import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import type { AutoMovieMotionHumanTasks } from "../../templates/everyday/tasks/AutoMovieMotionHumanTasks";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Grip the needle on the entered base, trace the stitch, then key any fingers over the trace. */
export const SEW_STITCH: ReturnType<typeof AutoMovieMotionCompiler.human<AutoMovieMotionHumanTasks.SewInstant>> =
  prepareBuiltinMotion<AutoMovieMotionHumanTasks.SewInstant>(() =>
    AutoMovieMotionCompiler.human<AutoMovieMotionHumanTasks.SewInstant>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      parts: [
        {
          type: "input",
          operation: "custodyCarry",
          index: 0,
          stopOnRefusal: true,
        },
        { type: "input", operation: "traceAlong", index: 1 },
        {
          type: "input",
          operation: "handSequence",
          index: 2,
          over: [2],
          skipEmpty: true,
        },
      ],
      policy: { decisive: "pierced" },
    }),
  );
