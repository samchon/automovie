import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Ride the saddle on the caller's clock, then hold both feet on their live pedals over it. */
export const compileVehicleUnicycle: ReturnType<typeof AutoMovieMotionCompiler.human<"pedal">> =
  prepareBuiltinMotion<"pedal">(
    (): ReturnType<typeof AutoMovieMotionCompiler.human<"pedal">> =>
      AutoMovieMotionCompiler.human<"pedal">({
        type: "human",
        timing: { type: "supported", index: 0 },
        base: { type: "input", operation: "ride", index: 0 },
        parts: [],
        each: { index: 0, operations: ["footPlant", "footPlant"], over: [0] },
        policy: { decisive: "pedal" },
      }),
  );
