import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePhysicalShapeSurfaceAnchor,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IHumanPoseBones } from "./IHumanPoseBones";
import { preparePoseBones } from "./preparePoseBones";
import type { IHumanColliderPlacementPlaced } from "./IHumanColliderPlacementPlaced";
import { prepareHumanCollidersPlaced } from "./prepareHumanCollidersPlaced";
import { AutoMovieEngineVector3, AutoMovieEngineQuaternion, AutoMovieEnginePhysics } from "@automovie/engine";
import { HUMAN_MATERIAL_CONTACT_NORMAL } from "./HUMAN_MATERIAL_CONTACT_NORMAL";
import { prepareResolveHumanPosture } from "./resolveHumanPosture";

/*
 * Bind actual Human exterior geometry against a horizontal unbounded floor.
 */
export function humanMaterialContactPrepareFloor(
  body: IAutoMovieMotionHumanBody,
  names: readonly AutoMovieHumanoidBone[],
): (
  posture: IAutoMovieMotionHumanPosture,
  height: number,
) => IAutoMovieMotionHumanContactWindow.IMaterial | undefined {
  const bones: IHumanPoseBones = preparePoseBones(
    body,
    names,
  );
  const placed: ( bones: IAutoMovieResolvedBones, ) => IHumanColliderPlacementPlaced[] =
    prepareHumanCollidersPlaced(body, names);
  const down: IAutoMovieVector3 = AutoMovieEngineVector3.scale(HUMAN_MATERIAL_CONTACT_NORMAL, -1);
  const resolve = prepareResolveHumanPosture(body);
  return (posture, height) => {
    let best: IAutoMovieMotionHumanContactWindow.IMaterial | undefined;
    for (const segment of placed(bones(resolve(posture).pose))) {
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
