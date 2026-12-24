import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { listPasses } from "./listPasses";

/** Find how near two moving places come to each other, metres. */
export function findNearestPass(
  a: IAutoMovieStagedCurve,
  b: IAutoMovieStagedCurve,
  from: number,
  to: number,
): number {
  return listPasses(a, b, from, to).reduce(
    (least, { distance }) => Math.min(least, distance),
    Infinity,
  );
}
