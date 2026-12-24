import type { ILooseSpot } from "./ILooseSpot";

/** Whether something that a pair keeps belongs to one point of its touch, and not to the pair as a whole. */
export function isPoint({ kind }: Pick<ILooseSpot, "kind">): boolean {
  return kind !== "rolls" && kind !== "side";
}
