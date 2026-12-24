import { HumanPopulationBuild } from "../../../executable/population/HumanPopulationBuild";
import { HumanPopulationEnds } from "../../../executable/population/HumanPopulationEnds";
import type { IMotionHumanPerson } from "./IMotionHumanPerson";
import type { MOTION_HUMAN_PEOPLE } from "./MOTION_HUMAN_PEOPLE";

/**
 * One end of the capture harness's ANSUR 1988 boundary population as a test
 * person.
 *
 * @todo Waits for the survey and its boundary population to live in the Human
 *   package, which owns bodies and measures. A run there then writes each person
 *   once as a row of parameters and mass. This function reads that row, and
 *   `executable/population` leaves this package.
 *
 * @param name The end's name.
 * @returns Its Human parameters and surveyed mass.
 */
export function motionHumanPerson(
  name: MOTION_HUMAN_PEOPLE.Name,
): IMotionHumanPerson {
  const { parameters, massKg } = HumanPopulationBuild.subject(
    HumanPopulationEnds.ENDS.find((end) => end.name === name)!,
  );
  return { mass: massKg, params: parameters };
}
