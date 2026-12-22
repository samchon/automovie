import { HumanPopulation } from "../../../executable/population/HumanPopulation";
import type { IMotionHumanPerson } from "./IMotionHumanPerson";
import type { MOTION_HUMAN_PEOPLE } from "./MOTION_HUMAN_PEOPLE";

/**
 * One end of the capture harness's ANSUR 1988 boundary population as a test
 * person.
 *
 * @param name The end's name.
 * @returns Its Human parameters and surveyed mass.
 */
export function motionHumanPerson(
  name: MOTION_HUMAN_PEOPLE.Name,
): IMotionHumanPerson {
  const { parameters, massKg } = HumanPopulation.subject(
    HumanPopulation.ENDS.find((end) => end.name === name)!,
  );
  return { mass: massKg, params: parameters };
}
