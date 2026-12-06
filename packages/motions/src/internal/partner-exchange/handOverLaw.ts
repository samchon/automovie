import { HANDOVER_INTERRUPTS } from "./HANDOVER_INTERRUPTS";
import { planHandOver } from "./planHandOver";

/** The prepared law for this partner action. */
export const handOverLaw = {
  name: "handOver",
  interrupts: HANDOVER_INTERRUPTS,
  plan: planHandOver,
} as const;
