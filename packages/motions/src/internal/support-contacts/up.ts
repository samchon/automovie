import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { CRAWL_LIFT } from "../floor-support/crawl/CRAWL_LIFT";

/**
 * A point a stepping limb's rise up.
 */
export function up(point: IAutoMovieVector3): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(point, { x: 0, y: CRAWL_LIFT, z: 0 });
}
