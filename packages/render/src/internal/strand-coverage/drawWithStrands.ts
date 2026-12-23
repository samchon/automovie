import * as THREE from "three";

import { isShaderMaterial } from "../three-kinds/isShaderMaterial";
import { MESH_STRANDS } from "./MESH_STRANDS";
import type { IStrandLook } from "./IStrandLook";
import type { IStrands } from "./IStrands";
import { STRAND_OFFSET } from "./STRAND_OFFSET";
import { prepareStrandLook } from "./prepareStrandLook";

/**
 * Draw a beauty picture with every bound mesh of strands as its two parts.
 *
 * The parts are two material groups over the same triangles, put on the mesh
 * for this draw alone. Guide passes, masks, picks, collision and visibility
 * checks therefore read the mesh as it was built. Three draws the solid part
 * with the opaque objects and the thin part after them, against their depth.
 *
 * @throws {Error} After restoring every mesh, for strands without offsets.
 */
export function drawWithStrands(scene: THREE.Scene, draw: () => void): void {
  const restore: Array<() => void> = [];
  try {
    if (scene.overrideMaterial === null)
      scene.traverseVisible((object: THREE.Object3D): void => {
        const strands: IStrands | undefined = MESH_STRANDS.get(
          object as THREE.Mesh,
        );
        if (strands !== undefined) split(object as THREE.Mesh, strands);
      });
    draw();
  } finally {
    for (const step of restore.reverse()) step();
  }

  function split(mesh: THREE.Mesh, strands: IStrands): void {
    const { geometry, material }: THREE.Mesh = mesh;
    const sources: THREE.Material[] = [material].flat();
    // A custom program has no lit fragment to blend, so it draws as it is.
    if (sources.some(isShaderMaterial)) return;
    if (!geometry.hasAttribute(STRAND_OFFSET))
      throw new Error(
        `Strands "${mesh.name}" have no offsets: set the attribute AutoMovieRenderStrands.OFFSET on their geometry.`,
      );
    const groups: THREE.BufferGeometry["groups"] = geometry.groups;
    const own: THREE.BufferGeometry["groups"] = Array.isArray(material)
      ? groups
      : [{ start: 0, count: Infinity, materialIndex: 0 }];
    const looks: IStrandLook[] = sources.map(
      (source: THREE.Material): IStrandLook => prepareStrandLook(strands, source),
    );
    restore.push((): void => {
      mesh.material = material;
      geometry.groups = groups;
    });
    mesh.material = looks.flatMap(({ solid, thin }: IStrandLook): THREE.Material[] => [solid, thin]);
    geometry.groups = own.flatMap(({ materialIndex = 0, ...range }) => [
      { ...range, materialIndex: 2 * materialIndex },
      { ...range, materialIndex: 2 * materialIndex + 1 },
    ]);
  }
}
