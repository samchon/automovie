import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import type { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** The phases of getting onto a car's seat. */
type CarEntryPhase = ReturnType<
  typeof AutoMovieMotionHumanBase.carEntry
>["clock"]["phases"][number]["name"];

/** Get onto a car's seat, the head kept clear of the opening. */
export const CAR_ENTRY: ReturnType<
  typeof AutoMovieMotionCompiler.human<CarEntryPhase>
> = prepareBuiltinMotion<CarEntryPhase>(() =>
  AutoMovieMotionCompiler.human<CarEntryPhase>({
    type: "human",
    timing: { type: "input" },
    base: { type: "input", operation: "sided", index: 0 },
    parts: [{ type: "input", operation: "keepClear", index: 1, over: [0] }],
    policy: {
      decisive: "seated",
      interrupts: {},
      yields: ["leftHand", "rightHand", "leftArm", "rightArm"],
    },
  }),
);
