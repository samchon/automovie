import { RECEIVE_INTERRUPTS } from "./RECEIVE_INTERRUPTS";
import { planReceive } from "./planReceive";

/** The prepared law for this partner action. */
export const receiveLaw = {
  name: "receive",
  interrupts: RECEIVE_INTERRUPTS,
  plan: planReceive,
} as const;
