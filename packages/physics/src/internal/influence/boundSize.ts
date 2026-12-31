import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { SPARE } from "../free-flight/SPARE";
import { boundCurveMotion } from "./boundCurveMotion";
import { readSize } from "./readSize";

/** Bound the size of a law from above over `[from, to)`, in which it has no knot. It is 1 where none is stated. */
export function boundSize(
  size: IAutoMovieStagedCurve | null,
  from: number,
  to: number,
): {
  /** The size itself. */
  readonly most: number;
  /** The same without its sign. */
  readonly greatest: number;
} {
  if (size === null) return { most: 1, greatest: 1 };
  const own: number = readSize(size, from);
  const { speed, reach } = boundCurveMotion(size, from, to);
  const grows: number = upperSum(upperProduct(speed, upperSum(to, -from)), 2 * SPARE * reach);
  return { most: upperSum(own, grows), greatest: upperSum(Math.abs(own), grows) };
}
