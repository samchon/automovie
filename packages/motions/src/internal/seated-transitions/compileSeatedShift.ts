import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Scoot along the seat on the caller's seat clock, deciding at seat contact. */
export const compileSeatedShift: ReturnType<
  typeof AutoMovieMotionCompiler.human<"prepare" | "seatOff" | "seatContact">
> = prepareBuiltinMotion<"prepare" | "seatOff" | "seatContact">(
  (): ReturnType<typeof AutoMovieMotionCompiler.human<"prepare" | "seatOff" | "seatContact">> =>
    AutoMovieMotionCompiler.human<"prepare" | "seatOff" | "seatContact">({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "input", operation: "scoot", index: 0 },
      onBaseFailure: { events: "none" },
      parts: [],
      policy: { family: "shift", decisive: "seatContact" },
    }),
);
