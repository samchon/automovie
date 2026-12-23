import type {
  IAutoMovieControlRecordDepthRange,
  IAutoMovieDepthRange,
  IAutoMovieDrawDepthResult,
} from "@automovie/interface";

import type { IControlDepth } from "./IControlDepth";

/**
 * Join the depth measured in every output frame into one range for each shot.
 *
 * A shot is a run of frames that show the same placed shot, and its range runs
 * from the nearest to the farthest surface any of its frames shows. A shot
 * without a visible surface needs no range and keeps the one before it.
 *
 * The range covers the whole shot because a range of each frame alone would
 * change the grey of a still object while something else moves.
 */
export function planControlDepth(
  law: IAutoMovieDepthRange["law"],
  frames: readonly IAutoMovieDrawDepthResult[],
): IControlDepth {
  const ranges: IAutoMovieControlRecordDepthRange[] = [];
  let shot: string | null | undefined;
  let current: IAutoMovieControlRecordDepthRange | undefined;
  let start: number = 0;
  for (const [frame, measured] of frames.entries()) {
    if (measured.shot !== shot) {
      shot = measured.shot;
      current = undefined;
      start = frame;
    }
    if (measured.extent === null) continue;
    if (current === undefined) {
      current = {
        // The first range also holds for the empty frames before it.
        frame: ranges.length === 0 ? 0 : start,
        nearMetres: measured.extent.near,
        farMetres: measured.extent.far,
      };
      ranges.push(current);
    } else {
      current.nearMetres = Math.min(current.nearMetres, measured.extent.near);
      current.farMetres = Math.max(current.farMetres, measured.extent.far);
    }
  }
  return { law, ranges };
}
