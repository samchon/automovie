import type { IAutoMoviePose } from "@automovie/interface";

import type { IGripKey } from "../../object-articulation/admit-human-driven-grip-keys/IGripKey";

/** A common pose and carrier frame for fitting the hands at one key. */
export interface IContactKey extends IGripKey {
  pose: IAutoMoviePose;
}
