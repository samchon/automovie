import type { AutoMovieHumanSide, AutoMovieHumanoidRegion } from "@automovie/interface";

/** Read which side of the staged posture meets the authored target. */
export function readStrikingDefenceSide(
  region: AutoMovieHumanoidRegion,
  lead: AutoMovieHumanSide,
): AutoMovieHumanSide {
  return /Left$/.test(region)
    ? "left"
    : /Right$/.test(region)
      ? "right"
      : lead;
}
