import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { HumanStickPhase } from "./HumanStickPhase";

/** Strike once with the entered grip still held. */
export const STICK_STROKE: ReturnType<typeof AutoMovieMotionCompiler.human<HumanStickPhase>> =
  prepareBuiltinMotion<HumanStickPhase>(() =>
    AutoMovieMotionCompiler.human<HumanStickPhase>({
      type: "human",
      timing: { type: "input" },
      base: { type: "entered", props: {} },
      parts: [
        { type: "input", operation: "reachArm", index: 0 },
        { type: "input", operation: "custodyCarry", index: 1 },
      ],
      policy: {
        decisive: "contact1",
        interrupts: defineHumanCuts({
          rows: [
            {
              target: "any",
              window: { start: "recover", end: 1 },
              blend: "smooth",
            },
          ],
        }),
      },
    }),
  );
