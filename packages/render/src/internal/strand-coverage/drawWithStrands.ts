import * as THREE from "three";

import { DIRECT_FAULTS } from "../draw-faults/DIRECT_FAULTS";
import { startSurfaceDrawing } from "../draw-faults/startSurfaceDrawing";
import { applyAuxiliaryMaterial } from "../raster-processing/applyAuxiliaryMaterial";
import { listShownObjects } from "../scene-assembly/listShownObjects";
import { isShaderMaterial } from "../three-kinds/isShaderMaterial";
import type { IStrandLook } from "./IStrandLook";
import type { IStrands } from "./IStrands";
import { MESH_STRANDS } from "./MESH_STRANDS";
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
 * Strands without offsets are drawn as an ordinary mesh, with a fault on it.
 *
 * @param shown The visible objects of the scene, where the caller lists them.
 */
export function drawWithStrands(
  scene: THREE.Scene,
  draw: () => void,
  shown?: readonly THREE.Object3D[],
): void {
  const report: ReturnType<typeof startSurfaceDrawing> = startSurfaceDrawing(
    scene,
  );
  const restore: Array<() => void> = [];
  try {
    if (scene.overrideMaterial === null)
      for (const object of shown ?? listShownObjects(scene)) {
        if (DIRECT_FAULTS.has(object)) DIRECT_FAULTS.delete(object);
        const strands: IStrands | undefined = MESH_STRANDS.get(
          object as THREE.Mesh,
        );
        if (strands !== undefined) split(object as THREE.Mesh, strands);
      }
    draw();
  } finally {
    for (const step of restore.reverse()) step();
  }

  function split(mesh: THREE.Mesh, strands: IStrands): void {
    const { geometry, material }: THREE.Mesh = mesh;
    const sources: THREE.Material[] = [material].flat();
    // A custom program has no lit fragment to blend, so it draws as it is.
    if (sources.some(isShaderMaterial)) return;
    if (!geometry.hasAttribute(STRAND_OFFSET)) {
      report(mesh, {
        code: "strand-offsets",
        message: `Strands "${mesh.name}" are drawn without the share of a pixel that each covers, because they have no offsets: set the attribute AutoMovieRenderStrands.OFFSET on their geometry.`,
      });
      return;
    }
    const groups: THREE.BufferGeometry["groups"] = geometry.groups;
    const own: THREE.BufferGeometry["groups"] = Array.isArray(material)
      ? groups
      : [{ start: 0, count: Infinity, materialIndex: 0 }];
    const looks: IStrandLook[] = sources.map(
      (source: THREE.Material): IStrandLook =>
        prepareStrandLook(strands, source),
    );
    const parts: THREE.Material[] = looks.flatMap(
      ({ solid, thin }: IStrandLook): THREE.Material[] => [solid, thin],
    );
    restore.push(applyAuxiliaryMaterial(mesh, parts));
    restore.push((): void => {
      geometry.groups = groups;
    });
    geometry.groups = own.flatMap(({ materialIndex = 0, ...range }) => [
      { ...range, materialIndex: 2 * materialIndex },
      { ...range, materialIndex: 2 * materialIndex + 1 },
    ]);
  }
}
