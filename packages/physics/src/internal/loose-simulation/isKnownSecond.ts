import type { ILooseCase } from "./ILooseCase";
import { listChanges } from "./listChanges";

/** Seconds that are one. */
const SAME: number = 1 / 1_073_741_824;

/** Whether something that is known begins, ends or jumps at a second. */
export function isKnownSecond(one: ILooseCase, second: number): boolean {
  return listChanges(one).some((change) => Math.abs(change - second) <= SAME);
}
