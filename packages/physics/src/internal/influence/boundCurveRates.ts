import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { IRates } from "./IRates";
import { boundCurveMotion } from "./boundCurveMotion";

/** Bound the numbers of a curve together as one vector over `[from, to)`, in which it has no knot. */
export function boundCurveRates(curve: IAutoMovieStagedCurve, from: number, to: number): IRates {
  const { reach, speed, acceleration, cubic } = boundCurveMotion(curve, from, to);
  return { terms: [reach, speed, acceleration / 2, cubic, 0, 0], rest: 0 };
}
