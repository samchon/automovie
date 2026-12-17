import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";

/** Reuse a named root or site frame already bound by a foot. */
export function sameFrame(
  a: IAutoMovieMotionFrameTarget,
  b: IAutoMovieMotionFrameTarget,
): boolean {
  return a === b || (a.type === "root" &&
    b.type === "root" &&
    a.entity === b.entity) ||
    (a.type === "site" &&
      b.type === "site" &&
      a.entity === b.entity &&
      a.site === b.site);
}
