import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieHumanoidBone, IAutoMovieMotionHumanBody, IAutoMovieMotionHumanContactWindow, IAutoMovieResolvedBone, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import { readHumanFoot } from "./readHumanFoot";
import { humanSupportPatchPoint } from "./humanSupportPatchPoint";

/*
 * A planted sole contributes its bearing outline, and a named region
 * contributes its touching point.
 */
export function HumanSupportPatch(
  body: IAutoMovieMotionHumanBody,
  bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  contact: IAutoMovieMotionHumanContactWindow,
  support?: IAutoMovieRigidTransform,
): IAutoMovieVector3[] {
  if (
    contact.region === undefined &&
    (contact.material === undefined || contact.support.kind === "ground") &&
    (contact.part === "leftFoot" || contact.part === "rightFoot")
  )
    return readHumanFoot(body, bones).base([
      contact.part === "leftFoot" ? "left" : "right",
    ]);
  if (contact.material !== undefined && support !== undefined)
    return (contact.material.patch ?? [contact.material.point]).map(
      (point: IAutoMovieVector3): IAutoMovieVector3 =>
        AutoMovieEngineVector3.add(
          support.position,
          AutoMovieEngineQuaternion.rotateVector(support.rotation, point),
        ),
    );
  return [humanSupportPatchPoint(body, bones, contact)];
}
