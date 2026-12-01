import type { IAutoMovieMotionHumanRegistration } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanReaction } from "./AutoMovieMotionHumanReaction";

/**
 * The reaction domain's table: each `AutoMovieMotionHumanReaction` template
 * with its descriptor, the data the grammar reads before it prepares one.
 */
export const AutoMovieMotionHumanReactionTable: readonly IAutoMovieMotionHumanRegistration<never>[] = [
  {
    template: AutoMovieMotionHumanReaction.knockdown,
    descriptor: {
      name: "knockdown",
      physical: true,
      // A knocked-down performer stays down for the count.
      interrupts: {},
      // A reaction interrupts whatever the body was doing, at any instant.
      accepts: AutoMovieMotionHumanCut.table({
        rows: [{ target: "any", window: "anytime", blend: "reflex" }],
      }),
    },
  },
];
