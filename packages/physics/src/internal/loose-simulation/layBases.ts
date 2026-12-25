import type { ILooseCase } from "./ILooseCase";
import { endBase } from "./endBase";

/** Lay the rest shapes that the parts have got by changes that ended at a second or before. */
export function layBases(one: ILooseCase, second: number): Float64Array {
  let bases: Float64Array = one.rest;
  for (
    const { during: { end } } of
    one.props.changes.flatMap((change) => (change.type === "shape" && change.during.end <= second ? [change] : [])).sort((
      a,
      b,
    ) => a.during.end - b.during.end)
  )
    bases = endBase(one, bases, end);
  return bases;
}
