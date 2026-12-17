import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { OfferCue } from "./OfferCue";

/** The receiving hand's take over the entered support; the outcome binds its cuts. */
export const compileReceive: ReturnType<
  typeof AutoMovieMotionCompiler.human<"approach" | "contact" | "release", OfferCue>
> = prepareBuiltinMotion<"approach" | "contact" | "release", OfferCue>(() =>
  AutoMovieMotionCompiler.human<"approach" | "contact" | "release", OfferCue>({
    type: "human",
    timing: { type: "prepared", index: 0 },
    base: { type: "entered", props: {} },
    parts: [{ type: "input", operation: "custodyReceive", index: 0 }],
    policy: { family: "receive" },
  }),
);
