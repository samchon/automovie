import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Bear a load from two planted feet, walking first when a route is given. */
export const WORK_LOAD_CARRY: ReturnType<
  typeof AutoMovieMotionCompiler.human<"carry" | "carried">
> = prepareBuiltinMotion<"carry" | "carried">(() =>
  AutoMovieMotionCompiler.human<"carry" | "carried">({
    type: "human",
    timing: { type: "input" },
    base: {
      type: "entered",
      props: { require: { base: "standing", planted: ["left", "right"] } },
    },
    parts: [
      { type: "inputs", index: 0, over: [0] },
      { type: "inputs", index: 1, over: [0, 1] },
    ],
    policy: {
      decisive: "carried",
      family: "carryWorkLoad",
      interrupts: defineHumanCuts({
        rows: [
          {
            target: "any",
            window: { start: 1, end: 1 },
            keep: ["stanceFoot", "grip"],
          },
        ],
      }),
    },
  }),
);
