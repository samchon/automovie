import type {
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionTargetPerson,
} from "@automovie/interface";

/**
 * The site a person target's region names on the other subject's body.
 *
 * A point its `tangent` lays beside the region rides the region's own bone
 * (`readHumanRegionTangent`), so whatever a reader asks of the body it is on
 * (whose body, which bone, whether it moves on its own) the site answers.
 *
 * @param target The person target.
 * @returns The region's site on the subject.
 */
export function readHumanPersonSite(
  target: IAutoMovieMotionTargetPerson,
): IAutoMovieMotionFrameTargetSite {
  return { type: "site", entity: target.subject, site: target.region };
}
