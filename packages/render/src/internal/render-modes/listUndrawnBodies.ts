import type { IAutoMovieLandmarkSet } from "@automovie/interface";
import type * as THREE from "three";

import { readRenderInspectionPath } from "../inspection-identity/readRenderInspectionPath";
import type { IRiggedObject } from "../skeletal-pose/IRiggedObject";
import { RIG_PLACES } from "../skeletal-pose/RIG_PLACES";
import { isSkinnedMesh } from "../three-kinds/isSkinnedMesh";
import type { ILandmarkBody } from "./ILandmarkBody";

/**
 * The visible bodies that a keypoint picture leaves out, by path: the drawn ones without
 * the places of any point, and every other one that has joints, by the object of its rig or
 * by the first skin of its skeleton.
 *
 * @param bodies The bodies that have the set of the picture.
 */
export function listUndrawnBodies(
  scene: THREE.Scene,
  bodies: readonly ILandmarkBody[],
): string[] {
  const drawn: Set<THREE.Object3D> = new Set(
    bodies.map(({ object }): THREE.Object3D => object),
  );
  const paths: string[] = bodies
    .filter((body): boolean => !body.set.points.some((point): boolean => stands(body, point)))
    .map(({ path }): string => path);
  const seen: Set<THREE.Skeleton> = new Set();
  function visit(object: IRiggedObject): void {
    if (!object.visible || drawn.has(object)) return;
    // What has no joint, such as a cup, has no pose to miss.
    const rigged: boolean = (object[RIG_PLACES]?.bones.length ?? 0) > 0;
    const skinned: boolean = isSkinnedMesh(object) && !seen.has(object.skeleton);
    if (isSkinnedMesh(object)) seen.add(object.skeleton);
    if (rigged || skinned)
      paths.push(readRenderInspectionPath({ root: scene, object }));
    if (!rigged) object.children.forEach(visit);
  }
  visit(scene);
  return paths;
}

function stands(
  body: ILandmarkBody,
  { source }: IAutoMovieLandmarkSet.IPoint,
): boolean {
  return source.every(
    (place): boolean => place.type === "surface" || body.has(place.joint),
  );
}
