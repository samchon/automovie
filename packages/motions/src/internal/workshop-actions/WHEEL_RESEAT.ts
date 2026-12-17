import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { WheelReseatPhase } from "./WheelReseatPhase";

/** Withdraw and remount the held wheel over the entered support. */
export const WHEEL_RESEAT: ReturnType<typeof AutoMovieMotionCompiler.human<WheelReseatPhase>> =
  prepareBuiltinMotion<WheelReseatPhase>(() =>
    AutoMovieMotionCompiler.human<WheelReseatPhase>({
      type: "human",
      timing: {
        type: "sequence",
        props: {
          phases: [
            {
              name: "bracing",
              length: { type: "parameter", name: "braceSeconds" },
              fixed: true,
              event: false,
            },
            {
              name: "supported",
              length: { type: "parameter", name: "extractSeconds" },
              fixed: true,
            },
            {
              name: "removed",
              length: { type: "parameter", name: "holdSeconds" },
              fixed: true,
            },
            {
              name: "returning",
              length: { type: "parameter", name: "installSeconds" },
              fixed: true,
            },
            {
              name: "mounted",
              length: { type: "parameter", name: "releaseSeconds" },
              fixed: true,
            },
            { name: "handsClear", length: 0, fixed: true },
          ],
        },
      },
      base: { type: "entered", props: {} },
      parts: [{ type: "input", operation: "custodyPlace", index: 0 }],
      policy: { decisive: "mounted", family: "reseatWheel" },
    }),
  );
