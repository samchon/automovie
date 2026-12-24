import type {
  IAutoMovieFrameOffset,
  IAutoMovieFrameReference,
} from "@automovie/interface";

import { shifted } from "./shifted";

/**
 * A site seen from inside its body.
 *
 * The outward normals of two sites that touch oppose each other. After half a turn
 * about `+Z` one of them agrees with the other, and both `+Z` run the same way.
 */
export function facing(site: IAutoMovieFrameReference): IAutoMovieFrameOffset {
  return shifted(site, undefined, { x: 0, y: 0, z: 1, w: 0 });
}
