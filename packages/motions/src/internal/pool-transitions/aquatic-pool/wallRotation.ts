import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3, IAutoMovieQuaternion } from "@automovie/interface";
import { HUMAN_MATERIAL_CONTACT_NORMAL } from "../../material-contact/geometry/HUMAN_MATERIAL_CONTACT_NORMAL";
import { prepareAlignHumanHandSurface } from "../../hand-kinematics/prepareAlignHumanHandSurface";

/**
 * Give an unstaged wall the lane's normal and true vertical depth axis.
 */
export function wallRotation(forward: IAutoMovieVector3): IAutoMovieQuaternion {
  return prepareAlignHumanHandSurface({
    normal: HUMAN_MATERIAL_CONTACT_NORMAL,
    forward: { x: 0, y: 0, z: -1 },
  })({
    normal: AutoMovieEngineVector3.scale(forward, -1),
    forward: { x: 0, y: 1, z: 0 },
  });
}
