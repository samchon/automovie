import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { RestLayerPhase } from "./RestLayerPhase";

/**
 * A rest with crossed arms over its entered support.
 *
 * Both arms are fitted together before the entered base. Each closure then
 * reads the base and that reach once, in row order, and only when both were
 * admitted. The act is an overlay decisive once placed. Each occurrence binds
 * its cuts.
 */
export const REST_CROSSED: ReturnType<typeof AutoMovieMotionCompiler.human<RestLayerPhase>> =
  prepareBuiltinMotion<RestLayerPhase>(() =>
    AutoMovieMotionCompiler.human<RestLayerPhase>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      parts: [
        { type: "input", operation: "reachBoth", index: 0, at: "beforeBase" },
      ],
      each: { index: 0, operations: ["handClose"], over: [0, 1] },
      policy: { decisive: "placed", overlay: true },
    }),
  );
