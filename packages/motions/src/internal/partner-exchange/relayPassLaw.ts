import type {
  AutoMovieMotionHumanActionKey,
  IAutoMovieMotionHumanActionLaw,
} from "@automovie/interface";
import { planRelayPass } from "./planRelayPass";

/**
 * The action's name.
 */
const RELAY_PASS_ACTION_NAME: AutoMovieMotionHumanActionKey = "relayPass";

/**
 * Cancel table: either role may be left once its arm is back on the run.
 */
const RELAY_PASS_ACTION_INTERRUPTS: IAutoMovieMotionHumanActionLaw["interrupts"] = {
  any: [
    { window: { start: "relax", end: 1 }, kind: "inertialize", entry: 0 },
  ],
};

/**
 * A pass is performed over a run: it claims one arm and its hand.
 */
const RELAY_PASS_OVERLAY: boolean = true;

/** The prepared law for this partner action. */
export const relayPassLaw = {
  name: RELAY_PASS_ACTION_NAME,
  interrupts: RELAY_PASS_ACTION_INTERRUPTS,
  overlay: RELAY_PASS_OVERLAY,
  plan: planRelayPass,
} as const;
