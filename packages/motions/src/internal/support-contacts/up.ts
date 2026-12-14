import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { CRAWL_LIFT } from "../floor-support/crawl/CRAWL_LIFT";

/**
 * A point a stepping limb's rise up.
 */
export function up(point: IAutoMovieVector3): IAutoMovieVector3 {
  return AutoMovieCoreVector3.add(point, { x: 0, y: CRAWL_LIFT, z: 0 });
}
