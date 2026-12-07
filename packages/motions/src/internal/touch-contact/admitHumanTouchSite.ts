import type {
  IAutoMovieMotionHumanTouchSite,
  IAutoMovieMotionHumanTouchSiteSite,
} from "@automovie/interface";

/**
 * The tagged mode of a site. Untagged sites predate the tag and declare no
 * exclusions, so the field each mode alone has tells them apart; an offset
 * has none of those fields.
 */
export function admitHumanTouchSite(
  input: IAutoMovieMotionHumanTouchSite.ISite,
): IAutoMovieMotionHumanTouchSiteSite {
  if (input.type !== undefined) return input;
  if ("draw" in input) return { type: "draw", draw: input.draw };
  if ("within" in input) return { type: "reach", within: input.within };
  if ("along" in input) return { type: "along", along: input.along };
  return {
    type: "offset",
    ...(input.up === undefined ? {} : { up: input.up }),
    ...(input.out === undefined ? {} : { out: input.out }),
  };
}
