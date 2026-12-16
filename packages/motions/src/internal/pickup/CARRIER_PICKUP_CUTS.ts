import type { IAutoMovieMotionHumanPreparedCuts } from "@automovie/interface";

import { defineHumanCuts } from "../action-cuts/defineHumanCuts";

/** Keep the pickup grip available as soon as the carrier grasp closes. */
export const CARRIER_PICKUP_CUTS: IAutoMovieMotionHumanPreparedCuts =
  defineHumanCuts({
    rows: [
      {
        target: "stand",
        window: { start: 0, end: "gripClosed" },
        blend: "deliberate",
      },
      {
        target: "stand",
        window: { start: "gripClosed", end: 1 },
        blend: "deliberate",
        keep: ["grip"],
      },
      {
        target: "takeFromCarrier",
        window: { start: "gripClosed", end: 1 },
        blend: "deliberate",
        keep: ["grip"],
      },
      {
        target: "walk",
        window: { start: "lifted", end: 1 },
        blend: "deliberate",
        keep: ["grip"],
      },
    ],
  });
