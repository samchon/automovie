import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareReadHumanFoot } from "./readHumanFoot";
import { prepareHumanSupportPatchPoint } from "./humanSupportPatchPoint";

/*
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
  const { material, part } = contact;
  if (
    contact.region === undefined &&
    (material === undefined || contact.support.kind === "ground") &&
    (part === "leftFoot" || part === "rightFoot")
  ) {
    const side: "left" | "right" = part === "leftFoot" ? "left" : "right";
    const foot: ReturnType<typeof prepareReadHumanFoot> =
      prepareReadHumanFoot(body);
    return (bones: IAutoMovieResolvedBones): IAutoMovieVector3[] =>
      foot(bones).base([side]);
  }
  const points: readonly IAutoMovieVector3[] | undefined =
    material === undefined ? undefined : (material.patch ?? [material.point]);
  const touching: ReturnType<typeof prepareHumanSupportPatchPoint> =
    prepareHumanSupportPatchPoint(body, contact);
  return (
    bones: IAutoMovieResolvedBones,
    support?: IAutoMovieRigidTransform,
  ): IAutoMovieVector3[] =>
    points !== undefined && support !== undefined
      ? points.map(
          (point: IAutoMovieVector3): IAutoMovieVector3 =>
            AutoMovieEngineVector3.add(
              support.position,
              AutoMovieEngineQuaternion.rotateVector(support.rotation, point),
            ),
        )
      : [touching(bones)];
}
