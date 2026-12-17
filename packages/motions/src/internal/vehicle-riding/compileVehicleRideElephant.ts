import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Ride astride on the caller's clock once the carried seat is admitted, deciding while riding. */
export const compileVehicleRideElephant: ReturnType<typeof AutoMovieMotionCompiler.human<"riding">> =
  prepareBuiltinMotion<"riding">(
    (): ReturnType<typeof AutoMovieMotionCompiler.human<"riding">> =>
      AutoMovieMotionCompiler.human<"riding">({
        type: "human",
        timing: { type: "supported", index: 0 },
        base: { type: "input", operation: "ride", index: 0 },
        parts: [],
        policy: { decisive: "riding" },
      }),
  );
