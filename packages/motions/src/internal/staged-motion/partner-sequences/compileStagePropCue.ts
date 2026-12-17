import { AutoMovieMotionCompiler } from "../../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../../motion-compiler/prepareBuiltinMotion";

/** Overlay the held prop's accent on the entered stance, cut by inertialization from the restore. */
export const compileStagePropCue: ReturnType<typeof AutoMovieMotionCompiler.human<"approach" | "accent" | "restore">> =
  prepareBuiltinMotion<"approach" | "accent" | "restore">(
    (): ReturnType<typeof AutoMovieMotionCompiler.human<"approach" | "accent" | "restore">> =>
      AutoMovieMotionCompiler.human<"approach" | "accent" | "restore">({
        type: "human",
        timing: { type: "prepared", index: 0 },
        base: { type: "prepared", index: 0 },
        parts: [{ type: "prepared", index: 1 }],
        policy: {
          overlay: true,
          decisive: "accent",
          interrupts: {
            any: [
              {
                window: { start: "restore", end: 1 },
                kind: "inertialize",
                entry: 0,
              },
            ],
          },
        },
      }),
  );
