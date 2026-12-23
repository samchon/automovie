import type { stretchedArm } from "./stretchedArm";

/** A place in shares of the performer's own arm. */
export interface ITeamPlace extends Omit<stretchedArm.IPlace, "beside"> {
  /** The palm lies on its side of the ball, or a head's radius out when no ball is held. */
  readonly beside?: true;
}
