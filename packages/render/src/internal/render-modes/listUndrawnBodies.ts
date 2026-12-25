import type { IAutoMovieLandmarkSet } from "@automovie/interface";
import type * as THREE from "three";

import { FORMATION_CLIP_BONES } from "../formation-instancing/FORMATION_CLIP_BONES";
import { readBoundFormationClip } from "../formation-instancing/readBoundFormationClip";
import { readRenderInspectionPath } from "../inspection-identity/readRenderInspectionPath";
import type { IRiggedObject } from "../skeletal-pose/IRiggedObject";
import { RIG_PLACES } from "../skeletal-pose/RIG_PLACES";
import { isSkinnedMesh } from "../three-kinds/isSkinnedMesh";
import type { ILandmarkBody } from "./ILandmarkBody";

/**
 * The visible bodies that a pose picture leaves out, by path: the drawn ones without
 * the places of any point, and every other one that has joints, by the object of its rig or
 * by the first skin of its skeleton. The members of a crowd that repeat a motion have their
 * joints on the graphics card alone, so the crowd is named as a whole.
 *
 * @param bodies The bodies that have the set of the picture, or null for the picture that
 *   draws the bones of every body, which lacks only the crowds.
 */
export function listUndrawnBodies(
  scene: THREE.Scene,
  bodies: readonly ILandmarkBody[] | null,
): string[] {
  const drawn: Set<THREE.Object3D> = new Set(
    bodies?.map(({ object }): THREE.Object3D => object),
  );
  const paths: string[] = (bodies ?? [])
    .filter((body): boolean => !body.set.points.some((point): boolean => stands(body, point)))
    .map(({ path }): string => path);
  const seen: Set<THREE.Skeleton> = new Set();
  const crowds: Set<THREE.Object3D> = new Set();
  function visit(object: IRiggedObject): void {
    if (!object.visible || drawn.has(object)) return;
    const clip = readBoundFormationClip(object);
    if (clip !== null) {
      // Bone-segments draws crowds whose baked clip carries bone segments.
      if (bodies === null && (FORMATION_CLIP_BONES.get(clip)?.length ?? 0) > 0)
        return;
      // Each batch of the crowd is a mesh of its own.
      const crowd: THREE.Object3D = object.parent ?? object;
      if (!crowds.has(crowd))
        paths.push(readRenderInspectionPath({ root: scene, object: crowd }));
      crowds.add(crowd);
      return;
    }
    // What has no joint, such as a cup, has no pose to miss.
    const rigged: boolean = (object[RIG_PLACES]?.bones.length ?? 0) > 0;
    const skinned: boolean = isSkinnedMesh(object) && !seen.has(object.skeleton);
    if (isSkinnedMesh(object)) seen.add(object.skeleton);
    if (bodies !== null && (rigged || skinned))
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
