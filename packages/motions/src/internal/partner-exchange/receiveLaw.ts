import type {
  AutoMovieMotionHumanActionName,
  IAutoMovieMotionHumanActionLaw,
} from "@automovie/interface";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { planReceive } from "./planReceive";

/**
 * The action's name.
 */
const RECEIVE_ACTION_NAME: AutoMovieMotionHumanActionName = "receive";

/**
 * Cancel table: only at the end, where a transfer's `taken` lies and an empty
 * hand is back. The share holds for every outcome, while `taken` is published
 * by a transfer alone.
 */
const RECEIVE_ACTION_INTERRUPTS: IAutoMovieMotionHumanActionLaw["interrupts"] = {
  stand: [
    {
      window: { start: 1, end: 1 },
      kind: "inertialize",
      entry: 0,
      blend: AutoMovieMotionHumanCut.blend("deliberate"),
    },
  ],
  walk: [
    {
      window: { start: 1, end: 1 },
      kind: "inertialize",
      entry: 0,
      blend: AutoMovieMotionHumanCut.blend("deliberate"),
    },
  ],
};

/** The prepared law for this partner action. */
export const receiveLaw = {
  name: RECEIVE_ACTION_NAME,
  interrupts: RECEIVE_ACTION_INTERRUPTS,
  plan: planReceive,
} as const;
