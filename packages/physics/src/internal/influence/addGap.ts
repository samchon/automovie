import { SPARE } from "../free-flight/SPARE";
import type { ISplitGap } from "./ISplitGap";

/** Bound the change of a sum. The parts that work against the change of the speeds add up to one that does. */
export function addGap(a: ISplitGap, b: ISplitGap): ISplitGap {
  return {
    placed: (a.placed + b.placed) * (1 + SPARE),
    sped: (a.sped + b.sped) * (1 + SPARE),
    driven: (a.driven + b.driven) * (1 + SPARE),
  };
}
