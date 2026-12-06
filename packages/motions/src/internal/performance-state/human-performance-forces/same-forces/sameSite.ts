import type { IAutoMovieHumanForceSite } from "@automovie/interface";

import { sameVector } from "./sameVector";

/** Whether two sites name the same region, or the same point on one bone. */
export function sameSite(
  a: IAutoMovieHumanForceSite,
  b: IAutoMovieHumanForceSite,
): boolean {
  return a.type === "region"
    ? b.type === "region" && a.region === b.region
    : b.type === "bone" && a.bone === b.bone && sameVector(a.point, b.point);
}
