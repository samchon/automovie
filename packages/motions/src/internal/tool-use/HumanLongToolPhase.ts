import type { IHumanLongToolKey } from "./IHumanLongToolKey";

/** The approach, every key of every stroke, and the return. */
export type HumanLongToolPhase =
  | "approach"
  | `${IHumanLongToolKey["name"]}${number}`
  | "ready"
  | "recover";
