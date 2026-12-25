import * as THREE from "three";

import type { IOwnedResource } from "../scene-assembly/IOwnedResource";
import type { ISymbolSlot } from "../scene-assembly/ISymbolSlot";
import { createSymbolSlot } from "../scene-assembly/createSymbolSlot";
import type { IRedrawnShape } from "./IRedrawnShape";

/** The shape that each mesh had before it was drawn anew. A mesh that is bound again reads it from here. */
const RESTS: ISymbolSlot<THREE.Mesh, THREE.BufferGeometry> =
  createSymbolSlot("automovieRedrawnShapeRest");

/** Give a mesh a shape of its own that may change with every sample, and keep the one of its model unchanged. */
export function prepareRedrawnShape(
  mesh: THREE.Mesh,
  own?: (resource: IOwnedResource) => void,
): IRedrawnShape {
  const rest: THREE.BufferGeometry = RESTS.get(mesh) ?? mesh.geometry;
  if (mesh.geometry !== rest) mesh.geometry.dispose();
  RESTS.set(mesh, rest);
  mesh.geometry = new THREE.BufferGeometry();
  own?.({ dispose: (): void => mesh.geometry.dispose() });
  function show(geometry: THREE.BufferGeometry): void {
    mesh.geometry.dispose();
    mesh.geometry = geometry;
  }
  return {
    rest,
    show,
    draw: (positions, normals, index): void => {
      const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      geometry.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
      if (index) geometry.setIndex([...index]);
      geometry.computeBoundingSphere();
      show(geometry);
    },
  };
}
