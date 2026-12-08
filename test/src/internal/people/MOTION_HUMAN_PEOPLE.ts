import type { IMotionHumanPerson } from "./IMotionHumanPerson";
import { M_AVERAGE } from "./M_AVERAGE";

/**
 * The canonical average man of the motion tests' ANSUR 1988 population by
 * name, carrying the Human parameters and surveyed mass a body is prepared
 * from, typed so the compiler checks every value against the Human's
 * parameters.
 */
export const MOTION_HUMAN_PEOPLE: Readonly<
  Record<MOTION_HUMAN_PEOPLE.Name, IMotionHumanPerson>
> = {
  "m-average": M_AVERAGE,
};

/** Companion types of {@link MOTION_HUMAN_PEOPLE}. */
export namespace MOTION_HUMAN_PEOPLE {
  /** A person's name. */
  export type Name = "m-average";
}
