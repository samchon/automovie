import type { ILinkBounds } from "./ILinkBounds";

/**
 * Bound a value of a law from above over `[from, to)`, in which no curve that it reads has a knot.
 *
 * @param links Frames of the links at `from`, as the law reads them.
 * @param bounds How far and how fast these links go in that time.
 * @returns The bound, rounded up. Infinity where the time is too long to tell one.
 */
export type IInfluenceBound = (
  from: number,
  to: number,
  links: readonly Float64Array[],
  bounds: ILinkBounds,
) => number;
