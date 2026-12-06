import type { AutoMovieHumanoidBone } from "@automovie/interface";
import type { Angles } from "./Angles";

/**
 * One trunk bone and the angle that the fit gives it, if any.
 */
export interface IFit {
  bone: AutoMovieHumanoidBone;
  fit: Angles | undefined;
}
