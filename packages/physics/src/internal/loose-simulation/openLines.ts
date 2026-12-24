import type { ILooseCase } from "./ILooseCase";
import type { ILooseSevered } from "./ILooseSevered";
import type { ILooseState } from "./ILooseState";
import { SAME } from "./SAME";
import { severMatters } from "./severMatters";

/** Part what known lines cut at a second, or give `null` when nothing opens there. */
export function openLines(
  one: ILooseCase,
  state: ILooseState,
  second: number,
): ILooseSevered | null {
  if (
    !one.matters.some(({ mesh }) => mesh.sides.some((side) => Math.abs(side.second - second) <= SAME))
  )
    return null;
  return severMatters(
    one,
    state,
    one.matters.map(() => []),
    second,
  );
}
