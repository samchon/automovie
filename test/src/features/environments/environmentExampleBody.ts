import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import type { IAutoMovieHumanCanonicalBody } from "@automovie/interface";

import type { IMotionHumanPerson } from "../internal/people/IMotionHumanPerson";
import { MOTION_HUMAN_PEOPLE } from "../internal/people/MOTION_HUMAN_PEOPLE";

/* The prepared body, once the first example asks for it. */
let prepared: IAutoMovieHumanCanonicalBody.IBody | undefined;

/**
 * Prepare the surveyed average actor shared by the compiled examples and
 * capture. The Human package supplies both the canonical rig and the polygon
 * geometry basis.
 *
 * The preparation depends on nothing but the fixed person, so it runs once per
 * process and every example reads the same body; no caller mutates it.
 */
export function environmentExampleBody(): IAutoMovieHumanCanonicalBody.IBody {
  if (prepared === undefined) {
    const person: IMotionHumanPerson = MOTION_HUMAN_PEOPLE["m-average"];
    prepared = AutoMovieHumanCanonicalBody.prepare(person.params, {
      id: "m-average",
      mass: person.mass,
    });
  }
  return prepared;
}
