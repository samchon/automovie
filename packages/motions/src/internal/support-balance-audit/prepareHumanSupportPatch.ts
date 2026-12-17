import { AutoMovieCoreRigidTransform } from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanGroundFrame } from "../floor-contact-audit/prepareHumanGroundFrame";
import { prepareReadHumanFoot } from "../foot-support/prepareReadHumanFoot";
import {
  prepareHumanGroundClearance,
} from "../law/prepareHumanGroundClearance";
import { prepareHumanSupportPatchPoint } from "../seeded-variation/prepareHumanSupportPatchPoint";

/**
 * A planted sole contributes its bearing outline, and a named region
 * contributes its touching point.
 * Parameter body: The body.
 * Parameter contact: The contact's window.
 * Returns: The reader of the points from the posed bones and the support's
 * placement.
 */
export function prepareHumanSupportPatch(
  body: IAutoMovieMotionHumanBody,
  contact: IAutoMovieMotionHumanContactWindow,
): (
  bones: IAutoMovieResolvedBones,
  support?: IAutoMovieRigidTransform,
) => IAutoMovieVector3[] {
  const { material, part, support } = contact;
  const fixed: IAutoMovieRigidTransform | undefined =
    support.kind === "ground" && support.frame !== undefined
      ? prepareHumanGroundFrame(support)
      : undefined;
  if (
    contact.region === undefined &&
    (material === undefined ||
      (support.kind === "ground" &&
      fixed === undefined)) &&
    (part === "leftFoot" || part === "rightFoot")
  ) {
    const side: "left" | "right" = part === "leftFoot" ? "left" : "right";
    const foot: ReturnType<typeof prepareReadHumanFoot> =
      prepareReadHumanFoot(body);
    const clearance: ReturnType<typeof prepareHumanGroundClearance> | undefined =
      fixed === undefined ? undefined : prepareHumanGroundClearance(fixed);
    return (bones: IAutoMovieResolvedBones): IAutoMovieVector3[] =>
      foot(bones).base([side], clearance);
  }
  const points: readonly IAutoMovieVector3[] | undefined =
    material === undefined ? undefined : (material.patch ?? [material.point]);
  if (points !== undefined && fixed !== undefined) {
    const world: IAutoMovieVector3[] = points.map(
      AutoMovieCoreRigidTransform.preparePoint(fixed),
    );
    return (): IAutoMovieVector3[] => world;
  }
  const touching: ReturnType<typeof prepareHumanSupportPatchPoint> =
    prepareHumanSupportPatchPoint(body, contact);
  return (
    bones: IAutoMovieResolvedBones,
    support?: IAutoMovieRigidTransform,
  ): IAutoMovieVector3[] =>
    points !== undefined && support !== undefined
      ? points.map(AutoMovieCoreRigidTransform.preparePoint(support))
      : [touching(bones)];
}
