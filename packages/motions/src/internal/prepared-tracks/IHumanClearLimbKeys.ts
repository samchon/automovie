import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { IHumanBeneathLimbKeys } from "./IHumanBeneathLimbKeys";
import type { IHumanInputSpeed } from "../action-preparation/IHumanInputSpeed";

/**
 * A limb's goals over the body beneath, kept clear of that body between them.
 */
export interface IHumanClearLimbKeys extends IHumanBeneathLimbKeys {
  /** The inputs that move while it plays; one left out is still. */
  speeds?: readonly IHumanInputSpeed[];

  /** The bones the limb touches by intent; none when absent. */
  touches?: readonly AutoMovieHumanoidBone[];
}
