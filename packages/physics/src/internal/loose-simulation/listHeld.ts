import type { ILooseHold } from "./ILooseHold";
import { leavesOf } from "./leavesOf";

/** List every point that a hold holds, those included that only tell the axes of an end or over which its way leads. */
export function listHeld(
  { a, b, over }: Pick<ILooseHold, "a" | "b" | "over">,
): readonly number[] {
  return [a, ...(over ?? []), b].flatMap((end) => leavesOf(end)).flatMap(
    ({ points, site }) => [...points, ...(site?.points ?? [])],
  );
}
