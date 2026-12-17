import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanCut } from "../../primitives/human/authoring";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Share the entered support, recovery cut and first contact of every stick stroke. */
export const prepareStrokeAction: ReturnType<typeof AutoMovieMotionCompiler.human<string>> =
  prepareBuiltinMotion<string>(() =>
    AutoMovieMotionCompiler.human<string>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      parts: [
        { type: "prepared", index: 0 },
        { type: "prepared", index: 1 },
      ],
      policy: {
        decisive: "contact1",
        interrupts: {
          any: [
            {
              window: { start: "recover", end: 1 },
              kind: "inertialize",
              entry: 0,
              blend: AutoMovieMotionHumanCut.blend("smooth"),
            },
          ],
        },
      },
    }),
  );
