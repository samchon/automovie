import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import type {
  IAutoMovieHumanCanonicalBody,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";
import { AutoMovieMotionHumanBody } from "@automovie/motions";

import type { IMotionHumanPerson } from "../people/IMotionHumanPerson";
import { MOTION_HUMAN_PEOPLE } from "../people/MOTION_HUMAN_PEOPLE";

/**
 * A real body for the motion benchmarks: the canonical average man of the ANSUR
 * 1988 population, prepared by Human at the skeleton level and wrapped as the
 * motions package's body.
 *
 * The person's Human parameters and surveyed mass are typed constants
 * (`MOTION_HUMAN_PEOPLE`). Each call prepares and wraps a new body, the
 * preparation tens of milliseconds and the wrapping, which solves the quiet
 * stance, hundreds; nothing is kept between calls, so no caller shares a body
 * with another. Use `humanFixture` for cases that need only the rig, profile,
 * measure or surfaces.
 *
 * @param name The person.
 * @returns A new body.
 */
export function motionHumanBody(
  name: motionHumanBody.Name,
): IAutoMovieMotionHumanBody {
  const person: IMotionHumanPerson = MOTION_HUMAN_PEOPLE[name];
  const prepared: IAutoMovieHumanCanonicalBody.IBody =
    AutoMovieHumanCanonicalBody.prepare(person.params, {
      mass: person.mass,
      id: name,
    });
  return AutoMovieMotionHumanBody.create(
    prepared.skeleton,
    prepared.profile,
    prepared.anthropometry,
  );
}

/** Companion types of {@link motionHumanBody}. */
export namespace motionHumanBody {
  /** The people of the fixture. */
  export type Name = MOTION_HUMAN_PEOPLE.Name;
}
