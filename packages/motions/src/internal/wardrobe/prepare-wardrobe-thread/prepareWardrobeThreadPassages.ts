import { AutoMovieMotionCompiler } from "../../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../../motion-compiler/prepareBuiltinMotion";

/**
 * Thread the garment on the passage clock, each occurrence naming its clear
 * event as decisive. Index zero lets a leg passage carry the body; index one
 * sleeves the arm over the entered support, fitting the sleeve first.
 */
export const prepareWardrobeThreadPassages: readonly ReturnType<typeof AutoMovieMotionCompiler.human<string>>[] =
  [false, true].map(
    (
      sleeve: boolean,
    ): ReturnType<typeof AutoMovieMotionCompiler.human<string>> =>
      prepareBuiltinMotion<string>(
        (): ReturnType<typeof AutoMovieMotionCompiler.human<string>> =>
          AutoMovieMotionCompiler.human<string>({
            type: "human",
            timing: { type: "prepared", index: 0 },
            base: sleeve
              ? { type: "entered", props: {} }
              : { type: "input", operation: "reachThread", index: 0 },
            parts: sleeve
              ? [
                  {
                    type: "input",
                    operation: "reachThread",
                    index: 0,
                    at: "beforeBase",
                  },
                ]
              : [],
            policy: { family: "wardrobe" },
          }),
      ),
  );
