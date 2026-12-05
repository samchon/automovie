import type {
  AutoMovieMotionHumanActionName,
  IAutoMovieMotionHumanActionLaw,
} from "@automovie/interface";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { planHandshake } from "./planHandshake";

/**
 * The action's name.
 */
const HANDSHAKE_ACTION_NAME: AutoMovieMotionHumanActionName = "handshake";

/**
 * Cancel table: withdrawn before the hands meet, or ended once they start
 * back. Every outcome publishes `ready` and `relax`, a shake's `clasp` and
 * `release` at the same instants.
 */
const HANDSHAKE_ACTION_INTERRUPTS: IAutoMovieMotionHumanActionLaw["interrupts"] = {
  stand: [
    {
      window: { start: 0, end: "ready" },
      kind: "inertialize",
      entry: 0,
      blend: AutoMovieMotionHumanCut.blend("deliberate"),
    },
    {
      window: { start: "relax", end: 1 },
      kind: "inertialize",
      entry: 0,
      blend: AutoMovieMotionHumanCut.blend("deliberate"),
    },
  ],
  walk: [
    {
      window: { start: "relax", end: 1 },
      kind: "inertialize",
      entry: 0,
      blend: AutoMovieMotionHumanCut.blend("deliberate"),
    },
  ],
};

/** The prepared law for this partner action. */
export const handshakeLaw = {
  name: HANDSHAKE_ACTION_NAME,
  interrupts: HANDSHAKE_ACTION_INTERRUPTS,
  plan: planHandshake,
} as const;
