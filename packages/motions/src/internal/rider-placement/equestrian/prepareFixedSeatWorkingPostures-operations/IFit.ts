import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { FixedSeatAngles } from "../FixedSeatAngles";

/**
 * One trunk bone and the angle that the fit gives it, if any.
 */
export interface IFit {
  bone: AutoMovieHumanoidBone;
  fit: FixedSeatAngles | undefined;
}
