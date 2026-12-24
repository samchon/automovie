import type { ILooseCase } from "./ILooseCase";
import { readBase } from "./readBase";

/** Seconds that are one. */
const SAME: number = 1 / 1_073_741_824;

/** Keep the rest shapes that a change has reached when it ends at a second. */
export function endBase(
  one: ILooseCase,
  bases: Float64Array,
  second: number,
): Float64Array {
  const ended = one.props.changes.filter(
    (change) => change.type === "shape" && Math.abs(change.during.end - second) <= SAME,
  );
  return ended.length === 0
    ? bases
    : readBase(
        { matters: one.matters, props: { ...one.props, changes: ended } },
        bases,
        second,
      );
}
