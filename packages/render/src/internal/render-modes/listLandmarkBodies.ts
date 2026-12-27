import type { IAutoMovieLandmarkSet } from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderLandmarkSupply } from "../../scene/viewer/IAutoMovieRenderLandmarkSupply";
import { prepareInspectionPathMatcher } from "../inspection-identity/prepareInspectionPathMatcher";
import { readRenderInspectionPath } from "../inspection-identity/readRenderInspectionPath";
import type { IRigPlaces } from "../skeletal-pose/IRigPlaces";
import type { IRiggedObject } from "../skeletal-pose/IRiggedObject";
import { RIG_PLACES } from "../skeletal-pose/RIG_PLACES";
import { isSkinnedMesh } from "../three-kinds/isSkinnedMesh";
import type { ILandmarkBody } from "./ILandmarkBody";

/**
 * The visible bodies that have a landmark set of this name, in scene order.
 *
 * A body has it when its rig states one, or when the subject supplies one for its path,
 * which is then drawn in place of the rig's. With everything beneath it, it is one body.
 */
export function listLandmarkBodies(
  scene: THREE.Scene,
  id: string,
  supplies: readonly IAutoMovieRenderLandmarkSupply[],
): ILandmarkBody[] {
  const matchers = supplies
    .filter(({ set }): boolean => set.id === id)
    .map(({ set, figures }) => ({
      set,
      patterns: figures.map(prepareInspectionPathMatcher),
    }));
  const bodies: ILandmarkBody[] = [];
  function visit(object: IRiggedObject): void {
    if (!object.visible) return;
    const path: string = readRenderInspectionPath({ root: scene, object });
    const rig: IRigPlaces | undefined = object[RIG_PLACES];
    const set: IAutoMovieLandmarkSet | undefined = path === ""
      ? undefined
      : (matchers.find(({ patterns }): boolean =>
          patterns.some((match): boolean => match(path)),
        )?.set ?? rig?.sets.find((own): boolean => own.id === id));
    if (set) bodies.push(open(path, object, set, rig));
    else object.children.forEach(visit);
  }
  visit(scene);
  return bodies;
}

function open(
  path: string,
  object: THREE.Object3D,
  set: IAutoMovieLandmarkSet,
  rig: IRigPlaces | undefined,
): ILandmarkBody {
  const nodes: ReadonlyMap<string, THREE.Object3D> = listJoints(object);
  return {
    path,
    object,
    set,
    has: (joint): boolean => rig?.has(joint) === true || nodes.has(joint),
    stand: (joint, offset): THREE.Vector3 | null => {
      if (rig?.has(joint)) return rig.stand(joint, offset);
      const node: THREE.Object3D | undefined = nodes.get(joint);
      const { x, y, z } = offset ?? { x: 0, y: 0, z: 0 };
      return node
        ? new THREE.Vector3(x, y, z).applyMatrix4(node.matrixWorld)
        : null;
    },
  };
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
