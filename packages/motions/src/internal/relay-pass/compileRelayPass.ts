import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { RelayPassPhase } from "./RelayPassPhase";

/**
 * Swing the passing arm over the entered support on the run's clock. Index by
 * whether a carrier runs the root, whose arm overlays the carried run.
 */
export const compileRelayPass: readonly ReturnType<typeof AutoMovieMotionCompiler.human<RelayPassPhase>>[] =
  [false, true].map(
    (
      carried: boolean,
    ): ReturnType<typeof AutoMovieMotionCompiler.human<RelayPassPhase>> =>
      prepareBuiltinMotion<RelayPassPhase>(
        (): ReturnType<typeof AutoMovieMotionCompiler.human<RelayPassPhase>> =>
          AutoMovieMotionCompiler.human<RelayPassPhase>({
            type: "human",
            timing: { type: "prepared", index: 0 },
            base: { type: "entered", props: {} },
            parts: [{ type: "input", operation: "reachArm", index: 0 }],
            policy: {
              family: "relayPass",
              decisive: "pass",
              ...(carried ? { overlay: true } : {}),
            },
          }),
      ),
  );
