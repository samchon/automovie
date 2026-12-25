import type {
  IAutoMovieFigureBone,
  IAutoMovieRingModule,
  IAutoMovieVector3,
} from "@automovie/interface";
import * as THREE from "three";

import { isMesh } from "../three-kinds/isMesh";
import type { IHumanPolygonHead } from "./IHumanPolygonHead";
import type { IHumanPolygonSection } from "./IHumanPolygonSection";

/**
 * Emit the mannequin's rigid modules from the engine's ring modules, the one
 * statement of the body's simple solid form: the same rings and ring points the
 * physical profile takes its colliders from, so the drawn surface and the
 * collision surface share every vertex.
 *
 * @param head The bone whose module carries the face.
 */
export function buildHumanPolygonParts(
  modules: readonly IAutoMovieRingModule[],
  head: string,
  boneAt: (name: string) => IAutoMovieFigureBone,
  add: (
    bone: IAutoMovieFigureBone,
    rings: IHumanPolygonSection[],
    axis: THREE.Vector3,
    breadth?: THREE.Vector3,
    topPole?: [number, number, number],
    basePole?: THREE.Vector3,
  ) => THREE.Group,
): IHumanPolygonHead {
  function three(value: IAutoMovieVector3): THREE.Vector3 {
    return new THREE.Vector3(value.x, value.y, value.z);
  }
  let headObject: THREE.Group | undefined;
  for (const module of modules) {
    const group: THREE.Group = add(
      boneAt(module.bone),
      module.rings.map(
        (
          ring: IAutoMovieRingModule.IRing,
        ): IHumanPolygonSection => ({
          centre: three(ring.centre),
          depth: ring.depth,
          breadth: ring.breadth,
          points: ring.points.map(three),
        }),
      ),
      three(module.axis),
      module.breadth === null ? undefined : three(module.breadth),
      module.pole === null
        ? undefined
        : [module.pole.x, module.pole.y, module.pole.z],
      module.basePole === undefined ? undefined : three(module.basePole),
    );
    if (module.bone === head) headObject = group;
  }
  if (headObject === undefined)
    throw new Error("Polygon drawing requires the head module");
  const headMesh: THREE.Object3D | undefined = headObject.children[0];
  if (headMesh === undefined || !isMesh(headMesh))
    throw new Error("Polygon drawing requires the head module's mesh");
  headMesh.geometry.computeBoundingBox();
  const headBox: THREE.Box3 = headMesh.geometry.boundingBox!;
  return { headObject, headMesh, headBox };
}
