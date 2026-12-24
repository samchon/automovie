import type { ILooseCase } from "./ILooseCase";
import { SAME } from "./SAME";
import { listChanges } from "./listChanges";

/** Whether something that is known begins, ends or jumps at a second. */
export function isKnownSecond(one: ILooseCase, second: number): boolean {
  return listChanges(one).some((change) => Math.abs(change - second) <= SAME);
}
