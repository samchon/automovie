import { AutoMovieHumanCanonicalBody } from "@automovie/human/canonical";
import type {
  IAutoMovieHumanCanonicalBody,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";
import { AutoMovieMotionHumanBody } from "@automovie/motions";

import { M_AVERAGE } from "../../../support/people/M_AVERAGE";

/**
 * A performer's motion body prepared the way an installed consumer prepares
 * one: the average man's Human parameters and mass (`M_AVERAGE`) through
 * `AutoMovieHumanCanonicalBody.prepare`, then
 * `AutoMovieMotionHumanBody.create`, both from their package entries.
 *
 * The SDK cases call it instead of reading a stored fixture because the
 * preparation path is part of what they verify; the folder also runs inside a
 * generated production against the packed packages, where no fixture exists.
 *
 * @param id The skeleton and profile id.
 * @returns A new body.
 */
export function sdkBody(id: string): IAutoMovieMotionHumanBody {
  const canonical: IAutoMovieHumanCanonicalBody.IBody =
    AutoMovieHumanCanonicalBody.prepare(M_AVERAGE.params, {
      id,
      mass: M_AVERAGE.mass,
    });
  return AutoMovieMotionHumanBody.create(
    canonical.skeleton,
    canonical.profile,
    canonical.anthropometry,
  );
}
