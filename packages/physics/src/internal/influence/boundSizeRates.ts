import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { IRates } from "./IRates";
import { boundCurveRates } from "./boundCurveRates";
import { boundSize } from "./boundSize";
import { stillRates } from "./stillRates";

/** Bound the size of a law over `[from, to)`, in which it has no knot. It is 1 where none is stated. */
export function boundSizeRates(size: IAutoMovieStagedCurve | null, from: number, to: number): IRates {
  if (size === null) return stillRates(1);
  const { terms: [reach, ...rates], rest }: IRates = boundCurveRates(size, from, to);
  return { terms: [Math.min(reach!, boundSize(size, from, to).greatest), ...rates], rest };
}
