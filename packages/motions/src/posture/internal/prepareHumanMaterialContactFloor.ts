import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePhysicalShapeSurfaceAnchor,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_MATERIAL_CONTACT_NORMAL } from "./HUMAN_MATERIAL_CONTACT_NORMAL";
import type { IHumanColliderPlacementPlaced } from "./IHumanColliderPlacementPlaced";
import type { IHumanPoseBones } from "./IHumanPoseBones";
import { prepareHumanCollidersPlaced } from "./prepareHumanCollidersPlaced";
import { preparePoseBones } from "./preparePoseBones";
import { prepareResolveHumanPosture } from "./prepareResolveHumanPosture";

/*
 * Bind actual Human exterior geometry against a horizontal unbounded floor.
 */
export function prepareHumanMaterialContactFloor(
  body: IAutoMovieMotionHumanBody,
  names: readonly AutoMovieHumanoidBone[],
): (
  posture: IAutoMovieMotionHumanPosture,
  height: number,
) => IAutoMovieMotionHumanContactWindow.IMaterial | undefined {
  const bones: IHumanPoseBones = preparePoseBones(body, names);
  const resolve = prepareResolveHumanPosture(body);
  const read = prepareHumanMaterialContactFloorBones(body, names);
  return (posture, height) => read(bones(resolve(posture).pose), height);
}

/* Bind floor anchors to a caller's already resolved pose. */
export function prepareHumanMaterialContactFloorBones(
  body: IAutoMovieMotionHumanBody,
  names: readonly AutoMovieHumanoidBone[],
): (
  bones: IAutoMovieResolvedBones,
  height: number,
) => IAutoMovieMotionHumanContactWindow.IMaterial | undefined {
  // Each shape's surface-anchor reader is prepared once with its segment.
  const placed: (
    bones: IAutoMovieResolvedBones,
  ) => IHumanColliderPlacementPlaced<IAnchor[]>[] =
    prepareHumanCollidersPlaced(
      body,
      names,
      (segment: IAutoMovieMotionHumanColliders.ISegment): IAnchor[] =>
        segment.shapes.map(
          (shape: IAutoMovieMotionHumanColliders.ISegment["shapes"][number]) =>
            AutoMovieEnginePhysics.preparePhysicalShapeSurfaceAnchor(shape),
        ),
    );
  const down: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    HUMAN_MATERIAL_CONTACT_NORMAL,
    -1,
  );
  return (bones, height) => {
    let best: IAutoMovieMotionHumanContactWindow.IMaterial | undefined;
    for (const segment of placed(bones)) {
      const direction: IAutoMovieVector3 =
        AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.inverse(segment.pose.rotation),
          down,
        );
      for (const anchor of segment.prepared) {
        const {
          point,
        }: IAutoMoviePhysicalShapeSurfaceAnchor.IResult = anchor(
          segment.pose,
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

/*
 * A shape's surface-anchor reader.
 */
type IAnchor = ReturnType<
  typeof AutoMovieEnginePhysics.preparePhysicalShapeSurfaceAnchor
>;
