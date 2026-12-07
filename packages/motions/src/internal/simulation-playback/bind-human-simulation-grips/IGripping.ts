import type { IHumanSimulationMember } from "../IHumanSimulationMember";
import { prepareCarrier as placeHumanSimulationImpulsesPrepareCarrier } from "../place-human-simulation-impulses/prepareCarrier";

/**
 * A simulated performer, as a grip reads it.
 */
export interface IGripping {
  /** The performer. */
  member: IHumanSimulationMember;

  /** By the bone's index, the place of its segment in the profile. */
  places: readonly (number | undefined)[];

  /** The profile segment that carries a rig bone. */
  carrier: ReturnType<typeof placeHumanSimulationImpulsesPrepareCarrier>;
}
