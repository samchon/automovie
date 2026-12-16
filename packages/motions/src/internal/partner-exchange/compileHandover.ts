import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { OfferCue } from "./OfferCue";

/** The giving hand's offer over the entered support; the outcome binds its cuts. */
export const compileHandover: ReturnType<
  typeof AutoMovieMotionCompiler.human<"approach" | "contact" | "release", OfferCue>
> = prepareBuiltinMotion<"approach" | "contact" | "release", OfferCue>(() =>
  AutoMovieMotionCompiler.human<"approach" | "contact" | "release", OfferCue>({
    type: "human",
    timing: { type: "prepared", index: 0 },
    base: { type: "entered", props: {} },
    parts: [{ type: "input", operation: "custodyGive", index: 0 }],
    policy: { family: "handOver", decisive: "offered" },
  }),
);
