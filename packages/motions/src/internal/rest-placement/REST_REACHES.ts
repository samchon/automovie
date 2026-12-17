import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { RestLayerPhase } from "./RestLayerPhase";

/**
 * A rest without crossed arms over its entered support, indexed first by the
 * number of moving hands and then by whether akimbo variations are reported.
 *
 * One moving hand reaches alone and two are fitted together, both before the
 * entered base as the rest has always solved them. The report follows. The
 * act is an overlay decisive once placed. Each occurrence binds its cuts.
 */
export const REST_REACHES: readonly (readonly ReturnType<typeof AutoMovieMotionCompiler.human<RestLayerPhase>>[])[] =
  Array.from({ length: 3 }, (
    _: unknown,
    hands: number,
  ): readonly ReturnType<typeof AutoMovieMotionCompiler.human<RestLayerPhase>>[] =>
    Array.from({ length: 2 }, (
      _: unknown,
      reported: number,
    ): ReturnType<typeof AutoMovieMotionCompiler.human<RestLayerPhase>> =>
      prepareBuiltinMotion<RestLayerPhase>(() =>
        AutoMovieMotionCompiler.human<RestLayerPhase>({
          type: "human",
          timing: { type: "prepared", index: 0 },
          base: { type: "entered", props: {} },
          parts: [
            ...(hands === 0
              ? []
              : [{
                  type: "input" as const,
                  operation: hands === 1 ? "reachArm" as const : "reachBoth" as const,
                  index: 0,
                  at: "beforeBase" as const,
                }]),
            ...(reported === 0 ? [] : [{ type: "prepared" as const, index: 0 }]),
          ],
          policy: { decisive: "placed", overlay: true },
        }),
      ),
    ),
  );
