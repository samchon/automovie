import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { PrepareHumanBase } from "../part-composition/PrepareHumanBase";

/** The entered posture over the carrier and an ordered finding list, with the occurrence's clock. */
export const prepareReleaseOverlay: PrepareHumanBase =
  prepareBuiltinMotion<string>(
    (): ReturnType<typeof AutoMovieMotionCompiler.human<string>> =>
      AutoMovieMotionCompiler.human<string>({
        type: "human",
        timing: { type: "prepared", index: 0 },
        base: { type: "entered", props: {} },
        parts: [],
        tail: { type: "prepared", index: 0 },
        policy: { overlay: true },
      }),
  );
