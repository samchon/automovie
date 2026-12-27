import type { IAutoMovieRigLooseMatter } from "@automovie/interface";

/** Whether a link holds some point of a loose part. */
export function isHeld(
  { fixed }: Pick<IAutoMovieRigLooseMatter, "fixed">,
): boolean {
  return fixed.some(({ points }) => points.length > 0);
}
