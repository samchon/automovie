import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Stand up from the seat on the caller's seat clock, deciding at standing. */
export const compileSeatedRise: ReturnType<
  typeof AutoMovieMotionCompiler.human<"prepare" | "seatOff" | "standing">
> = prepareBuiltinMotion<"prepare" | "seatOff" | "standing">(
  (): ReturnType<typeof AutoMovieMotionCompiler.human<"prepare" | "seatOff" | "standing">> =>
    AutoMovieMotionCompiler.human<"prepare" | "seatOff" | "standing">({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "input", operation: "standUp", index: 0 },
      onBaseFailure: { events: "none" },
      parts: [],
      policy: { family: "rise", decisive: "standing" },
    }),
);
