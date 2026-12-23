import type * as THREE from "three";

import { prepareInspectionPathMatcher } from "../inspection-identity/prepareInspectionPathMatcher";
import { readRenderInspectionPath } from "../inspection-identity/readRenderInspectionPath";
import { isSkinnedMesh } from "../three-kinds/isSkinnedMesh";
import type { ILandmarkBody } from "./ILandmarkBody";

/**
 * The topmost visible objects that any of the patterns matches, in scene order,
 * each with its joints.
 */
export function listLandmarkBodies(
  scene: THREE.Scene,
  patterns: readonly string[],
): ILandmarkBody[] {
  const matchers: ((path: string) => boolean)[] = patterns.map(
    prepareInspectionPathMatcher,
  );
  const bodies: ILandmarkBody[] = [];
  function visit(object: THREE.Object3D): void {
    if (!object.visible) return;
    const path: string = readRenderInspectionPath({ root: scene, object });
    if (path !== "" && matchers.some((match): boolean => match(path)))
      bodies.push({ path, joints: listJoints(object) });
    else for (const child of object.children) visit(child);
  }
  visit(scene);
  return bodies;
}

/** Joints by name: the bones of the skins first, then every other object. */
function listJoints(body: THREE.Object3D): Map<string, THREE.Object3D> {
  const joints: Map<string, THREE.Object3D> = new Map();
  function add(object: THREE.Object3D): void {
    if (object.name !== "" && !joints.has(object.name))
      joints.set(object.name, object);
  }
  body.traverse((object: THREE.Object3D): void => {
    if (isSkinnedMesh(object)) object.skeleton.bones.forEach(add);
  });
  body.traverse(add);
  return joints;
}
