import * as THREE from "three";

import type { IRigPlaces } from "../skeletal-pose/IRigPlaces";
import type { IRiggedObject } from "../skeletal-pose/IRiggedObject";
import { RIG_PLACES } from "../skeletal-pose/RIG_PLACES";
import { isBone } from "../three-kinds/isBone";
import type { IBoneLink } from "./IBoneLink";

/**
 * What tells the two ends of every bone of a scene.
 *
 * A body that is bound to a rig gives the links of its rig, whether it is drawn by a skin
 * or by rigid parts. Every other skeleton gives its bones.
 */
export function listBoneEnds(scene: THREE.Scene): IBoneLink["ends"][] {
  const ends: IBoneLink["ends"][] = [];
  function visit(object: IRiggedObject): void {
    const rig: IRigPlaces | undefined = object[RIG_PLACES];
    if (rig?.bones.length) {
      for (const [parent, child] of rig.bones)
        ends.push((): ReturnType<IBoneLink["ends"]> => {
          const from: THREE.Vector3 | null = rig.stand(parent);
          const to: THREE.Vector3 | null = rig.stand(child);
          return from && to && [from, to];
        });
      return;
    }
    const { parent }: THREE.Object3D = object;
    if (isBone(object) && parent !== null && isBone(parent))
      ends.push((): ReturnType<IBoneLink["ends"]> => [
        new THREE.Vector3().setFromMatrixPosition(parent.matrixWorld),
        new THREE.Vector3().setFromMatrixPosition(object.matrixWorld),
      ]);
    object.children.forEach(visit);
  }
  visit(scene);
  return ends;
}
