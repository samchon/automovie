import { AutoMovieMotionCompiler } from "../../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../../motion-compiler/prepareBuiltinMotion";

/**
 * Strike the arm over the entered stance through release, launch the ball
 * from that arm, then open the hand over the original context. A refused arm
 * suppresses the launch while the hand still opens. A refused launch ends the
 * delivery before the hand opens. Operands are the arm, the launch and the
 * fingers. The bound tail follows them.
 */
export const prepareBallThrow: ReturnType<typeof AutoMovieMotionCompiler.human<"deliver" | "release">> =
  prepareBuiltinMotion<"deliver" | "release">(() =>
    AutoMovieMotionCompiler.human<"deliver" | "release">({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      parts: [
        { type: "input", operation: "reachStrike", index: 0, over: [0] },
        {
          type: "input",
          operation: "custodyLaunch",
          index: 1,
          over: [0, 1],
          stopOnRefusal: true,
        },
        { type: "input", operation: "handShape", index: 2 },
      ],
      tail: { type: "prepared", index: 0 },
      policy: { decisive: "release" },
    }),
  );
