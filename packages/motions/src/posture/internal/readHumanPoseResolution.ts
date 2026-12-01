import { AutoMovieEngineKinematics } from "@automovie/engine";
import type { IAutoMoviePoseResolution } from "@automovie/interface";

/*
 * The FK reader an evaluation reads: the one its parent lends, or a fresh
 * native reader where none is lent.
 * Parameter source: The lent reader or its getter.
 * Returns: The reader.
 */
export function readHumanPoseResolution(
  source?: IAutoMoviePoseResolution.ISource,
): IAutoMoviePoseResolution {
  if (source === undefined)
    return AutoMovieEngineKinematics.preparePoseResolution();
  return typeof source === "function" ? source() : source;
}
