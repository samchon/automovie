import type { IAutoMovieMotionHumanPartInput } from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { PUMPS } from "./PUMPS";
import type { SelectedSignPhase } from "./SelectedSignPhase";

export const prepareSelectedSign: ReturnType<typeof AutoMovieMotionCompiler.human<SelectedSignPhase>> =
  prepareBuiltinMotion<SelectedSignPhase>(() =>
    AutoMovieMotionCompiler.human<SelectedSignPhase>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      parts: [
        { type: "input", operation: "add", index: 0 },
        ...PUMPS.map((
          _: (typeof PUMPS)[number],
          index: number,
        ): IAutoMovieMotionHumanPartInput =>
          ({ type: "input", operation: "of", index: index + 1 })),
        { type: "input", operation: "handSequence", index: PUMPS.length + 1 },
      ],
      policy: { decisive: "reveal" },
    }),
  );
