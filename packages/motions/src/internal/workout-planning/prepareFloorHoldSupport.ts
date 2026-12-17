import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** The four-contact support alone, decided once supported and never cut away. */
export const prepareFloorHoldSupport: ReturnType<typeof AutoMovieMotionCompiler.human<"settle" | "supported" | "held">> =
  prepareBuiltinMotion<"settle" | "supported" | "held">(() =>
    AutoMovieMotionCompiler.human<"settle" | "supported" | "held">({
      type: "human",
      timing: { type: "supported", index: 0 },
      base: { type: "input", operation: "support", index: 0 },
      parts: [],
      policy: { decisive: "supported", interrupts: {} },
    }),
  );
