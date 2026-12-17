import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { TRAVERSE_CUTS } from "./TRAVERSE_CUTS";
import { TRAVERSE_YIELDS } from "./TRAVERSE_YIELDS";

export const prepareTerrainTraverse: ReturnType<typeof AutoMovieMotionCompiler.human<string>> = prepareBuiltinMotion<string>(() =>
  AutoMovieMotionCompiler.human<string>({
    type: "human",
    timing: { type: "prepared", index: 0 },
    base: { type: "input", operation: "footwork", index: 0 },
    // A partial traverse ends with its retained footwork.
    onBaseFailure: { events: "all", uses: true },
    parts: [],
    policy: { family: "traverseTerrain", decisive: "arrived", interrupts: TRAVERSE_CUTS, yields: TRAVERSE_YIELDS },
  }),
);
