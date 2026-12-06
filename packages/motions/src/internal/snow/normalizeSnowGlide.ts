import type {
  IAutoMovieMotionHumanSurface,
  IAutoMovieMotionHumanSurfaceSnowGlide,
} from "@automovie/interface";

/**
 * The tagged technique of a snow glide, read where the selected snow law
 * plans. Untagged glides predate the tag; the type gives each technique the
 * other's parameters as `never`, so its own parameter tells them apart.
 */
export function normalizeSnowGlide(
  input: IAutoMovieMotionHumanSurface.ISnowGlideParams,
): IAutoMovieMotionHumanSurfaceSnowGlide {
  if (input.type !== undefined) return input;
  if (input.edgeTransfer !== undefined) return { ...input, type: "alpine" };
  if (input.nordic !== undefined) return { ...input, type: "nordic" };
  return { ...input, type: "plain" };
}
