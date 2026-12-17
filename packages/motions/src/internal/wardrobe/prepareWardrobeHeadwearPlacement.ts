import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { WardrobeHeadwearPhase } from "./WardrobeHeadwearPhase";

/**
 * Wear the held prop, then steady it with the free hand, over the entered
 * support on the measured clock.
 */
export const prepareWardrobeHeadwearPlacement: ReturnType<typeof AutoMovieMotionCompiler.human<WardrobeHeadwearPhase, "ready">> =
  prepareBuiltinMotion<WardrobeHeadwearPhase, "ready">(
    (): ReturnType<typeof AutoMovieMotionCompiler.human<WardrobeHeadwearPhase, "ready">> =>
      AutoMovieMotionCompiler.human<WardrobeHeadwearPhase, "ready">({
        type: "human",
        timing: { type: "prepared", index: 0 },
        base: { type: "entered", props: {} },
        parts: [
          { type: "input", operation: "custodyPlace", index: 0 },
          { type: "input", operation: "reachArm", index: 1 },
        ],
        policy: { family: "dress", overlay: true, decisive: "stroke" },
      }),
  );
