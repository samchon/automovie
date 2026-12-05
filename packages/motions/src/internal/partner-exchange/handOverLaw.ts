import type {
  AutoMovieMotionHumanActionName,
  IAutoMovieMotionHumanActionLaw,
} from "@automovie/interface";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { planHandOver } from "./planHandOver";

/**
 * The action's name.
 */
const HANDOVER_ACTION_NAME: AutoMovieMotionHumanActionName = "handOver";

/**
 * Cancel table: once the offer's hold ends, the hand is free in a transfer
 * and carries the kept prop otherwise. `offerEnd` is published by every
 * outcome, while `release` is published by a transfer alone.
 */
const HANDOVER_ACTION_INTERRUPTS: IAutoMovieMotionHumanActionLaw["interrupts"] = {
  stand: [
    {
      window: { start: "offerEnd", end: 1 },
      kind: "inertialize",
      entry: 0,
      blend: AutoMovieMotionHumanCut.blend("deliberate"),
    },
  ],
  walk: [
    {
      window: { start: "offerEnd", end: 1 },
      kind: "inertialize",
      entry: 0,
      blend: AutoMovieMotionHumanCut.blend("deliberate"),
    },
  ],
};

/** The prepared law for this partner action. */
export const handOverLaw = {
  name: HANDOVER_ACTION_NAME,
  interrupts: HANDOVER_ACTION_INTERRUPTS,
  plan: planHandOver,
} as const;
