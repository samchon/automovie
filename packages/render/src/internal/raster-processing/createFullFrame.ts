import * as THREE from "three";

import type { IFullFrame } from "./IFullFrame";
import { createScreenPlane } from "./createScreenPlane";

/** Open a quad that a program covers the whole target with. */
export function createFullFrame<Material extends THREE.Material>(
  input: "position" | "uv",
  material: Material,
): IFullFrame<Material> {
  const quad: THREE.Mesh<THREE.PlaneGeometry, Material> = new THREE.Mesh(
    createScreenPlane(input),
    material,
  );
  quad.frustumCulled = false;
  const frame: THREE.Scene = new THREE.Scene();
  frame.add(quad);
  return {
    quad,
    frame,
    camera: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
  };
}
