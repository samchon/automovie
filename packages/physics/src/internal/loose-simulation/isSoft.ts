import type { ILooseRule } from "./ILooseRule";

/** Whether a pair gives way by what its materials or a statement tell, so that a blow is taken up over a depth. */
export function isSoft(
  { kind, give, layers }: Pick<ILooseRule, "kind" | "give" | "layers">,
): boolean {
  return kind === "meets" && (give !== null || layers.length > 0);
}
