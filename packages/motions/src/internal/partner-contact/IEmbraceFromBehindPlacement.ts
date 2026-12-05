import type { AutoMovieHumanoidBone } from "@automovie/interface";
import type { IEmbraceFromBehindSolution } from "./IEmbraceFromBehindSolution";

/**
 * A solved embrace with the partner's bone its chest bears on.
 */
export interface IEmbraceFromBehindPlacement extends IEmbraceFromBehindSolution {
  /**
   * The partner's torso bone whose collider lies nearest the chest's: the
   * chest's computed contact.
   */
  chest: AutoMovieHumanoidBone;
}
