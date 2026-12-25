import type { ILooseCase } from "./ILooseCase";
import { readBase } from "./readBase";

/**
 * Find the rest shapes from which changes began that are under way at a second.
 *
 * A change goes evenly from its begin to its end. So the shape at a second between both and the
 * one at the end tell the one at the begin.
 *
 * @param now The rest shapes at that second.
 */
export function readStartBases(
  one: Pick<ILooseCase, "matters" | "props">,
  now: Float64Array,
  second: number,
): Float64Array {
  let out: Float64Array = now;
  for (const change of one.props.changes) {
    if (
      change.type !== "shape" ||
      !(second > change.during.start &&
      second < change.during.end)
    )
      continue;
    const share: number = (second -
      change.during.start) /
      (change.during.end -
      change.during.start);
    const wanted: Float64Array = readBase(
      { matters: one.matters, props: { ...one.props, changes: [change] } },
      out,
      change.during.end,
    );
    out =
      out.map((value, k) => (value === wanted[k] ? value : (value - share * wanted[k]) / (1 - share)));
  }
  return out;
}
