import type { IAutoMovieMotionHumanBody, AutoMovieHumanoidBone, IAutoMovieMotionHumanAuditTangleModel } from "@automovie/interface";

/*
 * The bones of a body whose colliders the audit reads, every segment of its
 * model: what a limb keeps clear of on another body, short of the parts a law
 * declares it rests on. The audits read every pair of segments of two bodies,
 * as trajopt and tesseract read every link pair
 * (`trajopt/src/collision_terms.cpp`, `tesseract/collision/bullet/src/
 * bullet_utils.cpp`), and an allowed contact is excluded by name, as MoveIt's
 * allowed-collision matrix lists the pairs allowed to touch; no subset of the
 * body is chosen by hand.
 * Parameter body: The body.
 * Returns: Every bone carrying a collider, in the model's part order.
 */
export function humanAuditModelSegments(
  body: IAutoMovieMotionHumanBody,
): readonly AutoMovieHumanoidBone[] {
  return body.tangle.parts.map(
      (
        part: IAutoMovieMotionHumanAuditTangleModel.IPart,
      ): AutoMovieHumanoidBone => part.bone,
    ).filter(
(value: AutoMovieHumanoidBone, at: number, list: readonly AutoMovieHumanoidBone[]): boolean => list.indexOf(value) === at,
);
}
