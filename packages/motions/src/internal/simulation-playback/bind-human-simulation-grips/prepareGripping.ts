import type { IHumanSimulationMember } from "../IHumanSimulationMember";
import { places as placeHumanSimulationImpulsesPlaces } from "../place-human-simulation-impulses/places";
import { prepareCarrier as placeHumanSimulationImpulsesPrepareCarrier } from "../place-human-simulation-impulses/prepareCarrier";
import type { IGripping } from "./IGripping";

/**
 * A performer with their profile's segments by bone.
 */
export function prepareGripping(member: IHumanSimulationMember): IGripping {
  return {
    member,
    places: placeHumanSimulationImpulsesPlaces(member.profile),
    carrier: placeHumanSimulationImpulsesPrepareCarrier(
      member.body,
      member.profile,
    ),
  };
}
