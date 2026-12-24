import type {
  AutoMovieHumanoidBone,
  IAutoMovieGeometryError,
  IAutoMovieModelPart,
} from "@automovie/interface";
import * as THREE from "three";

import { setDrawFault } from "../draw-faults/setDrawFault";
import { INSPECTION_IDENTITY_KEY } from "../inspection-identity/INSPECTION_IDENTITY_KEY";
import { applySceneObjectTransform } from "../skeletal-pose/applySceneObjectTransform";

/** Retain authored placement and part-skin joint identity when a surface is unavailable. */
export function placeUndrawnModelPart(
  part: IAutoMovieModelPart,
  root: THREE.Group,
  bones: ReadonlyMap<AutoMovieHumanoidBone, THREE.Bone>,
  parts: Map<string, THREE.Object3D>,
  findings: readonly IAutoMovieGeometryError[],
): void {
  const parent: THREE.Group | THREE.Bone | undefined = part.attachedBone === null
    ? root
    : bones.get(part.attachedBone);
  const placement: THREE.Group = new THREE.Group();
  setDrawFault(placement, {
    code: "part-undrawn",
    message: `The part "${part.id}" has no surface to draw. ${findings.map(({ reason }): string => reason).join(" ")}`.trimEnd(),
  });
  if (parent === undefined) setDrawFault(placement, {
    code: "bone-missing",
    message: `The part "${part.id}" stands on the root of the model, because the skeleton has no bone "${part.attachedBone}" to carry it.`,
  });
  placement.name = part.name ?? part.id;
  if (placement.name !== part.id)
    placement.userData[INSPECTION_IDENTITY_KEY] = part.id;
  if (part.transform !== null)
    applySceneObjectTransform(placement, part.transform);
  (parent ?? root).add(placement);
  parts.set(part.id, placement);
}
