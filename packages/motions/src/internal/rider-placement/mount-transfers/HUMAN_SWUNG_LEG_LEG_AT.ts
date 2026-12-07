import type { AutoMovieHumanSide } from "@automovie/interface";

import { HUMAN_SWUNG_LEG_LEGS } from "./HUMAN_SWUNG_LEG_LEGS";
import type { IHumanSwungLegLegBone } from "./IHumanSwungLegLegBone";
import { humanSwungLegLegAt } from "./humanSwungLegLegAt";

/**
 * Each side's leg bones by the bone's index in the rig: the stage that
 * declares the leg tells which bone is a leg's, so no list is searched.
 */
export const HUMAN_SWUNG_LEG_LEG_AT: Record<
  AutoMovieHumanSide,
  readonly (IHumanSwungLegLegBone | undefined)[]
> = {
  left: humanSwungLegLegAt(HUMAN_SWUNG_LEG_LEGS.left),
  right: humanSwungLegLegAt(HUMAN_SWUNG_LEG_LEGS.right),
};
