import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { BrickPlacementPhase } from "./BrickPlacementPhase";

/** Set the held brick over the entered support on the measured clock. */
export const prepareBrickBedding: ReturnType<typeof AutoMovieMotionCompiler.human<BrickPlacementPhase>> =
  prepareBuiltinMotion<BrickPlacementPhase>(
    (): ReturnType<typeof AutoMovieMotionCompiler.human<BrickPlacementPhase>> =>
      AutoMovieMotionCompiler.human<BrickPlacementPhase>({
        type: "human",
        timing: { type: "prepared", index: 0 },
        base: { type: "entered", props: {} },
        parts: [{ type: "input", operation: "custodyPlace", index: 0 }],
        policy: { decisive: "bedded" },
      }),
  );
