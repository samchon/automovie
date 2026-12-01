import type { IAutoMovieMotionHumanRegistration } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanStrike } from "./AutoMovieMotionHumanStrike";
import { STRIKING_DISCIPLINE } from "./internal/STRIKING_DISCIPLINE";

/**
 * The striking domain's table: each `AutoMovieMotionHumanStrike` template with
 * its descriptor, the data the grammar reads before it prepares one.
 */
export const AutoMovieMotionHumanStrikeTable: readonly IAutoMovieMotionHumanRegistration<never>[] = [
  {
    template: AutoMovieMotionHumanStrike.guard,
    descriptor: {
      name: "guard",
      interrupts: AutoMovieMotionHumanCut.table({
        rows: [
          { target: "guard", window: "anytime", blend: 0.15 },
          { target: "punch", window: "anytime", blend: 0.1 },
          { target: "kick", window: "anytime", blend: 0.1 },
          { target: "defend", window: "anytime", blend: 0.1 },
          { target: "step", window: "anytime", blend: 0.1 },
        ],
      }),
    },
  },
  {
    template: AutoMovieMotionHumanStrike.knee,
    descriptor: {
      name: "knee",
      interrupts: {},
      discipline: STRIKING_DISCIPLINE,
    },
  },
  {
    template: AutoMovieMotionHumanStrike.punch,
    descriptor: {
      name: "punch",
      interrupts: AutoMovieMotionHumanCut.table({
        rows: [
          {
            target: "punch",
            window: { start: "impact", end: 1 },
            blend: 0.12,
            keep: ["stanceFoot"],
          },
        ],
      }),
      discipline: STRIKING_DISCIPLINE,
    },
  },
  {
    template: AutoMovieMotionHumanStrike.closeStrike,
    descriptor: {
      name: "closeStrike",
      interrupts: AutoMovieMotionHumanCut.table({
        rows: [
          { target: "closeStrike", window: { start: "impact", end: 1 }, blend: 0.12 },
          { target: "punch", window: { start: "impact", end: 1 }, blend: 0.12 },
        ],
      }),
      discipline: STRIKING_DISCIPLINE,
    },
  },
  {
    template: AutoMovieMotionHumanStrike.footStrike,
    descriptor: {
      name: "footStrike",
      interrupts: AutoMovieMotionHumanCut.table({
        rows: [{ target: "footStrike", window: { start: "impact", end: 1 }, blend: 0.12 }],
      }),
      discipline: STRIKING_DISCIPLINE,
    },
  },
];
