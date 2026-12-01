import type { IAutoMovieMotionHumanBody, AutoMovieHumanoidBone, IAutoMovieMotionHumanPosture, IAutoMovieMotionHumanContactWindow, IAutoMovieResolvedBone, IAutoMovieVector3, IAutoMoviePhysicalShapeSurfaceAnchor } from "@automovie/interface";
import type { IHumanPoseBones } from "./IHumanPoseBones";
import { preparePoseBones } from "./preparePoseBones";
import type { IHumanColliderPlacementPlaced } from "./IHumanColliderPlacementPlaced";
import { prepareHumanCollidersPlaced } from "./prepareHumanCollidersPlaced";
import { AutoMovieEngineVector3, AutoMovieEngineQuaternion, AutoMovieEnginePhysics } from "@automovie/engine";
import { HUMAN_MATERIAL_CONTACT_NORMAL } from "./HUMAN_MATERIAL_CONTACT_NORMAL";
import { resolveHumanPosture } from "./resolveHumanPosture";

/*
 * Bind actual Human exterior geometry against a horizontal unbounded floor.
 */
export function humanMaterialContactPrepareFloor(
  body: IAutoMovieMotionHumanBody,
  names: ReadonlySet<AutoMovieHumanoidBone>,
): (
  posture: IAutoMovieMotionHumanPosture,
  height: number,
) => IAutoMovieMotionHumanContactWindow.IMaterial | undefined {
  const bones: IHumanPoseBones = preparePoseBones(
    body,
    names,
  );
  const placed: ( bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>, ) => IHumanColliderPlacementPlaced[] =
    prepareHumanCollidersPlaced(body, names);
  const down: IAutoMovieVector3 = AutoMovieEngineVector3.scale(HUMAN_MATERIAL_CONTACT_NORMAL, -1);
  return (posture, height) => {
    let best: IAutoMovieMotionHumanContactWindow.IMaterial | undefined;
    for (const segment of placed(bones(resolveHumanPosture(body, posture).pose))) {
      const direction: IAutoMovieVector3 =
        AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.inverse(segment.pose.rotation),
          down,
        );
      for (const shape of segment.shapes) {
        const {
          point,
        }: IAutoMoviePhysicalShapeSurfaceAnchor.IResult = AutoMovieEnginePhysics.physicalShapeSurfaceAnchor(
          segment.pose,
          shape,
          direction,
        );
        const clearance: number = point.y - height;
        if (best === undefined || clearance < best.clearance)
          best = {
            bone: segment.bone,
            point: { ...point, y: 0 },
            normal: HUMAN_MATERIAL_CONTACT_NORMAL,
            clearance,
          };
      }
    }
    return best;
  };
}
