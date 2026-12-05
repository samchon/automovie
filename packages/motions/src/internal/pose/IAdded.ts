import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { IRead } from "./IRead";

/** A bone and the angles added to it. */
export interface IAdded {
  bone: AutoMovieHumanoidBone;
  angles: readonly [IRead, IRead, IRead];
}
